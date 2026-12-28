import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nameStagedControls } from "./nameStagedControls";

const at = (x: number) => ({
  frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] },
  accepts: "both",
}) as const;
const leaf: IAutoMoviePart = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
    weight: { type: "measured", kg: 1 },
  },
  ports: { a: at(0), b: at(0.1) },
};

/** A door whose public control `swing` is called otherwise in its rig, and a bolt that follows it. */
function door(): IAutoMovieGeometryPartCompiled {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "door",
    root: {
      part: {
        type: "assembly",
        base: "post",
        uses: { post: { part: leaf }, wing: { part: leaf }, bolt: { part: leaf } },
        joins: {
          pin: {
            type: "hinge", from: { use: "post", name: "b" }, to: { use: "wing", name: "a" }, range: [0, 90],
          },
          slide: {
            type: "slide", from: { use: "wing", name: "b" }, to: { use: "bolt", name: "a" }, range: [0, 1],
            drive: "follower",
          },
        },
        controls: { swing: { joint: "pin" }, bolt: { joint: "slide" } },
        rig: {
          couplings: [{
            type: "table", id: "draw", leader: { of: "pin" }, follower: { of: "slide" },
            rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 1 }],
          }],
        },
      },
    },
  });
  assert.ok(made.success, JSON.stringify(made.success ? null : made.errors));
  return made.value;
}

describe("The public controls that a staging names", (): void => {
  const compiled = door();
  const bodies = new Map([["door", compiled]]);
  const { target } = compiled.controls.swing!;
  const name = <Value>(value: Value, body?: string): [Value, readonly IAutoMovieCompilerFinding[]] => {
    const errors: IAutoMovieCompilerFinding[] = [];
    return [nameStagedControls(value, bodies, errors, ["statements"], body), errors];
  };

  test("have the coordinate of the rig wherever a reference stands", (): void => {
    assert.notEqual(target, "swing");
    const statements = (of: string, bolt: string) => [
      { type: "keys", body: "door", keys: [{ values: [{ of, value: 3 }] }] },
      {
        type: "cycle",
        members: [{
          statements: [{
            type: "choice",
            options: [{ least: { type: "coordinate", coordinate: { body: "door", of } } }],
          }],
        }],
      },
      { type: "coupling", members: [{ body: "door", of }, { body: "door", of: bolt }] },
      { type: "keys", body: "elsewhere", keys: [{ values: [{ of: "swing", value: 1 }] }] },
    ];
    const [named, errors] = name(statements("swing", "bolt"));
    assert.deepEqual(errors, []);
    assert.deepEqual(named, statements(target, compiled.controls.bolt!.target));
    // The body of a start stands beside it.
    assert.deepEqual(name({ values: [{ of: "swing", value: 3 }] }, "door")[0], { values: [{ of: target, value: 3 }] });
  });

  test("are the joints that a release names", (): void => {
    const release = (joints: readonly string[], body = "door") => ({ type: "release", body, joints });
    assert.deepEqual(name([release(["swing", "bolt"]), release(["swing"], "elsewhere")]), [
      [release([target, compiled.controls.bolt!.target]), release(["swing"], "elsewhere")],
      [],
    ]);
    const [named, errors] = name([release(["pin"])]);
    assert.deepEqual(named, [release(["pin"])]);
    assert.deepEqual(
      errors.map(({ kind, segments, value }) => [kind, segments, value]),
      [["reference", ["statements", 0, "joints", 0], "pin"]],
    );
  });

  test("leave the same object where none is named", (): void => {
    const value = [{ type: "instant", id: "swing", at: { type: "second", second: 1 } }, { body: "elsewhere", of: "swing" }];
    const [named, errors] = name(value);
    assert.equal(named, value);
    assert.deepEqual(errors, []);
  });

  test("have their place written out only for a finding", (): void => {
    let written: number = 0;
    const segments: (string | number)[] = ["statements"];
    segments[Symbol.iterator] = (): ArrayIterator<string | number> => {
      ++written;
      return segments.values();
    };
    const keys = (of: string) =>
      Array.from({ length: 40 }, (_, i) => ({ body: "door", keys: [{ values: [{ of, value: i }], points: [0, i, 1] }] }));
    for (const [of, faults] of [["swing", 0], ["hatch", 40]] as const) {
      written = 0;
      const errors: IAutoMovieCompilerFinding[] = [];
      nameStagedControls(keys(of), bodies, errors, segments);
      assert.deepEqual([errors.length, written], [faults, faults]);
      for (const [i, error] of errors.entries())
        assert.deepEqual(error.segments, ["statements", i, "keys", 0, "values", 0, "of"]);
    }
  });

  test("that the model does not have or that follow another one are told at their place", (): void => {
    const [named, errors] = name([
      { body: "door", keys: [{ values: [{ of: "toString", value: 1 }, { of: "bolt", value: 1 }] }] },
    ]);
    assert.deepEqual(errors.map(({ kind, segments, value }) => [kind, segments, value]), [
      ["reference", ["statements", 0, "keys", 0, "values", 0, "of"], "toString"],
      ["unsupported", ["statements", 0, "keys", 0, "values", 1, "of"], "bolt"],
    ]);
    assert.equal(named[0]!.keys[0]!.values[0]!.of, "toString");
  });
});
