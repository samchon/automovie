import type {
  IAutoMovieAimDriver,
  IAutoMovieCopyDriver,
  IAutoMovieDriver,
  IAutoMovieDrivenDriver,
  IAutoMovieIKDriver,
  IAutoMovieParentDriver,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareResolveWorldDrivers } from "./prepareResolveWorldDrivers";

const parent: IAutoMovieParentDriver = {
  type: "parent",
  owner: "follower",
  parent: "anchor",
  translation: true,
  rotation: false,
  scale: false,
};
const aim: IAutoMovieAimDriver = {
  type: "aim",
  owner: "observer",
  target: "follower",
  aimAxis: { x: 1, y: 0, z: 0 },
  upAxis: { x: 0, y: 0, z: 1 },
  worldUp: { x: 0, y: 0, z: 1 },
  influence: 1,
};

// These rest matrices have no rotation. In column-major order, the first
// three diagonal entries carry scale and the fourth column carries position.
function frame(
  x: number,
  y: number,
  z: number,
  sx: number = 1,
  sy: number = 1,
  sz: number = 1,
): number[] {
  return [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1];
}

function localAt(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function closeVector(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries())
    assert.ok(Math.abs(actual[i]! - value) < 1e-12);
}

describe("prepared world drivers", () => {
  test("changes selected parent components and updates descendants", () => {
    const anchor = frame(10, 20, 30, 2, 4, 6);
    const sibling = frame(7, 8, 9);
    const world = new Map([
      ["anchor", anchor],
      ["follower", frame(1, 3, 5, 3, 5, 7)],
      ["child", frame(4, 13, 26, 3, 5, 7)],
      ["sibling", sibling],
    ]);
    const read = prepareResolveWorldDrivers(
      [parent],
      new Map([["follower", ["child"]]]),
    );

    assert.deepEqual(read(world, new Map([["child", localAt(1, 2, 3)]])), []);
    // The child offset is scaled by the preserved follower basis (3, 5, 7).
    assert.deepEqual(world.get("follower"), frame(10, 20, 30, 3, 5, 7));
    assert.deepEqual(world.get("child"), frame(13, 30, 51, 3, 5, 7));
    assert.equal(world.get("anchor"), anchor);
    assert.equal(world.get("sibling"), sibling);
  });

  test("runs world drivers in order and returns fresh deferred entries", () => {
    const copy: IAutoMovieCopyDriver = {
      type: "copy",
      owner: "follower",
      source: "anchor",
      translation: true,
      rotation: false,
      scale: false,
      influence: 1,
    };
    const driven: IAutoMovieDrivenDriver = {
      type: "driven",
      source: { kind: "pointer", pointer: "/input", valueType: "scalar" },
      output: { kind: "pointer", pointer: "/output", valueType: "scalar" },
      inRange: { from: 0, to: 1 },
      outRange: { from: 0, to: 1 },
    };
    const short: IAutoMovieIKDriver = {
      type: "ik",
      solver: "twoBone",
      chain: ["root", "tip"],
      goal: "unresolved",
      pole: null,
      iterations: null,
      influence: 1,
    };
    const read = prepareResolveWorldDrivers(
      [copy, parent, driven, aim, short],
      new Map([["observer", ["tip"]]]),
    );
    const local = new Map([["tip", localAt(2, 0, 0)]]);

    for (const direction of [1, -1, 1]) {
      const world = new Map([
        ["anchor", frame(0, direction * 3, 0)],
        ["follower", frame(3, 0, 0)],
        ["observer", frame(0, 0, 0)],
        ["tip", frame(2, 0, 0)],
      ]);
      const deferred: IAutoMovieDriver[] = read(world, local);

      // Aim looks along the new Y position, after the parent moved the target.
      closeVector(world.get("observer")!.slice(0, 3), [0, direction, 0]);
      closeVector(world.get("tip")!.slice(12, 15), [0, direction * 2, 0]);
      assert.deepEqual(deferred, [copy, driven, short]);
      deferred.reverse();
    }
  });

  test("refuses invalid aim axes and influence at use", () => {
    const zero = { x: 0, y: 0, z: 0 };
    const invalid: [Partial<IAutoMovieAimDriver>, RegExp][] = [
      [{ aimAxis: zero }, /aim aimAxis must be non-zero/],
      [{ upAxis: zero }, /aim upAxis must be non-zero/],
      [{ worldUp: zero }, /aim worldUp must be non-zero/],
      [{ influence: 1.1 }, /aim influence must be between 0 and 1/],
    ];

    for (const [change, message] of invalid) {
      const read = prepareResolveWorldDrivers([{ ...aim, ...change }], new Map());
      assert.throws(() => read(new Map(), new Map()), message);
    }
  });

  test("recovers on a later frame after a missing target", () => {
    const read = prepareResolveWorldDrivers([aim], new Map());
    const rest = frame(0, 0, 0);
    const world = new Map([["observer", rest]]);
    assert.throws(
      () => read(world, new Map()),
      /aim target node "follower" was not provided/,
    );
    assert.equal(world.get("observer"), rest);

    world.set("follower", frame(0, 2, 0));
    assert.deepEqual(read(world, new Map()), []);
    closeVector(world.get("observer")!.slice(0, 3), [0, 1, 0]);
  });
});
