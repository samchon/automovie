import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";

describe("resolvePartFits", () => {
  test("states the declared and counted overlaps on the built scene, sized with their occurrence", () => {
    for (const scale of [1, 2]) {
      const compiled = built(keyboard({}), scale);
      const [one, two, bed] = ["key1", "key2", "bed"].map(
        (name) => partsAt(compiled, name)[0]!,
      );
      assert.deepEqual(compiled.scene.fits, [
        { parts: [one, two], depth: 0.1 * scale },
        { parts: [one, bed], depth: 0.01 * scale },
        { parts: [two, bed], depth: 0.01 * scale },
      ]);
    }
  });

  test("keeps the model and warns when a declared fit names no part", () => {
    const result = AutoMovieGeometryModel.assemblePart({
      id: "keys",
      root: {
        part: keyboard({ fits: [{ parts: ["key1", "absent"], depth: 0.1 }] }),
      },
    });
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    assert.deepEqual(
      result.warnings?.map(({ reason }) => reason),
      ["No part at this path."],
    );
    // Only the fits of the counted group remain.
    assert.equal(result.value.scene.fits?.length, 2);
    assert.ok(!AutoMovieGeometryPartLaws.fits(result.value).success);
  });

  test("keeps the copies of a counted group apart from one another", () => {
    const checked = AutoMovieGeometryPartLaws.relations(built(keyboard({}), 1));
    assert.ok(checked.value !== null);
    const [row] = checked.value;
    assert.ok(row?.type === "apart");
    assert.deepEqual([row.things, row.from], [["key1", "key2"], ["key1", "key2"]]);
    // The two keys overlap, and neither is compared with itself.
    assert.ok(!checked.success);
    assert.equal(checked.errors.length, 1);
  });
});

function built(
  assembly: IAutoMoviePartAssembly,
  scale: number,
): IAutoMovieGeometryPartCompiled {
  const result = AutoMovieGeometryModel.assemblePart({
    id: "keys",
    root: { part: assembly, ...(scale !== 1 && { scale }) },
  });
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  return result.value;
}

function partsAt(
  compiled: IAutoMovieGeometryPartCompiled,
  name: string,
): readonly string[] {
  const occurrence = compiled.occurrences.find(
    ({ path }) => path.at(-1) === name,
  );
  assert.ok(occurrence, name);
  return occurrence.partIds;
}

/** Two counted keys whose 0.2 m boxes overlap by 0.1 m, above a bed. */
function keyboard(
  changes: Partial<IAutoMoviePartAssembly>,
): IAutoMoviePartAssembly {
  const port = (x: number, y: number): IAutoMoviePartPort => ({
    frame: { xyz: [x, y, 0], xyzw: [0, 0, 0, 1] },
    accepts: "both",
  });
  const box = (ports: IAutoMoviePartLeaf["ports"]): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      weight: { type: "measured", kg: 1 },
      color: "#808080",
      roughness: 0.5,
    },
    ports,
  });
  return {
    type: "assembly",
    base: "bed",
    uses: { bed: { part: box({ seat1: port(0, 0.5), seat2: port(0.1, 0.5) }) } },
    joins: {},
    fits: [{ parts: ["key1", "key2"], depth: 0.1 }],
    relations: [{ type: "apart", things: [], from: [] }],
    groups: [
      {
        index: "key",
        first: 1,
        count: { name: "keys", value: 2, least: 1, reason: "Whole keys." },
        each: {
          uses: { "key{key}": { part: box({ pin: port(0, 0) }) } },
          joins: {
            "key{key}": {
              type: "fixed",
              from: { use: "bed", name: "seat{key}" },
              to: { use: "key{key}", name: "pin" },
            },
          },
          fits: [{ parts: ["key{key}", "bed"], depth: 0.01 }],
          relationThings: { 0: ["key{key}"] },
          relationFrom: { 0: ["key{key}"] },
        },
      },
    ],
    ...changes,
  };
}
