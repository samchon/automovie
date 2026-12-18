import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieHeightRule,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import { placeEnvironmentSpace } from "./placeEnvironmentSpace";

describe("placeEnvironmentSpace", (): void => {
  it("places a constant surface, its ring, anchors and walkable ids in a turned frame", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const surface = floor({
      polygon: [
        { x: 1, y: 0, z: 2 },
        { x: 3, y: 0, z: 2 },
        { x: 3, y: 0, z: 4 },
        { x: 1, y: 0, z: 4 },
      ],
      anchor: { x: 1, y: 2, z: 3 },
      rampTo: { x: 2, y: 2.5, z: 3 },
      height: { kind: "constant", value: 2 },
    });
    const placed = placeEnvironmentSpace(
      "yard",
      { id: "deck", surfaces: [surface], walkable: ["deck"] },
      frame({ x: 3, y: 4, z: -2 }, QUARTER),
      (finding) => findings.push(finding),
    );
    assert.deepEqual(findings, []);
    assert.ok(placed !== null);
    assert.equal(placed.id, "yard/deck");
    const [patch] = placed.surfaces;
    assert.equal(patch!.id, "yard/deck/deck");
    const expected: readonly IAutoMovieVector3[] = [
      { x: 5, y: 0, z: -3 },
      { x: 5, y: 0, z: -5 },
      { x: 7, y: 0, z: -5 },
      { x: 7, y: 0, z: -3 },
    ];
    patch!.polygon.forEach((point, index) =>
      assert.ok(
        vclose(point, expected[index]!, 1e-12),
        `${JSON.stringify(point)} is not ${JSON.stringify(expected[index])}`,
      ),
    );
    assert.ok(vclose(patch!.anchor!, { x: 6, y: 6, z: -3 }, 1e-12));
    assert.ok(vclose(patch!.rampTo!, { x: 6, y: 6.5, z: -4 }, 1e-12));
    assert.equal(patch!.height?.kind, "constant");
    if (patch!.height?.kind === "constant")
      assert.ok(nclose(patch!.height.value, 6, 1e-12));
    assert.deepEqual(placed.walkable, ["yard/deck/deck"]);
  });

  it("turns a plane's slopes and height into the world", (): void => {
    const surface = floor({
      height: {
        kind: "plane",
        originHeight: 1,
        slopeX: 0.5,
        slopeZ: -0.25,
      },
    });
    const transform = frame({ x: 2, y: 3, z: -4 }, QUARTER);
    const placed = placeEnvironmentSpace(
      "yard",
      { id: "deck", surfaces: [surface], walkable: ["deck"] },
      transform,
      () => assert.fail("no finding expected"),
    );
    assert.ok(placed !== null);
    const rule = placed.surfaces[0]!.height;
    assert.ok(rule !== undefined && rule.kind === "plane");
    assert.ok(nclose(rule.slopeX, -0.25, 1e-12));
    assert.ok(nclose(rule.slopeZ, -0.5, 1e-12));
    assert.ok(nclose(rule.originHeight, 2.5, 1e-12));
    // Local origin and local (1, 2) keep their own height plus translation.
    assert.ok(
      nclose(
        rule.originHeight +
          rule.slopeX * transform.translation.x +
          rule.slopeZ * transform.translation.z,
        4,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        rule.originHeight + rule.slopeX * 4 + rule.slopeZ * -5,
        4,
        1e-12,
      ),
    );
  });

  it("shifts a graded rule and its relief and beds with an unturned frame", (): void => {
    const relief: IAutoMovieHeightRule.INoise = {
      kind: "noise",
      seed: "0123456789abcdef",
      originX: 0,
      originZ: 0,
      mean: 1,
      amplitude: 0.5,
      wavelength: 10,
      octaves: 2,
      roughness: 0.5,
    };
    const rule: IAutoMovieHeightRule.IGraded = {
      kind: "graded",
      extent: { x: -5, z: -5, width: 20, depth: 20 },
      relief,
      beds: [
        {
          polygon: [
            { x: -2, z: -2 },
            { x: 2, z: -2 },
            { x: 2, z: 2 },
            { x: -2, z: 2 },
          ],
          height: { kind: "plane", originHeight: 2, slopeX: 0.1, slopeZ: 0 },
          margin: 1,
          cut: 0.5,
          fill: 0.5,
        },
      ],
      tolerance: 0.05,
    };
    const surface = floor({ height: rule });
    const placed = placeEnvironmentSpace(
      "yard",
      { id: "land", surfaces: [surface], walkable: ["land"] },
      frame({ x: 3, y: 4, z: -2 }, IDENTITY),
      () => assert.fail("no finding expected"),
    );
    assert.ok(placed !== null);
    const moved = placed.surfaces[0]!.height;
    assert.ok(moved !== undefined && moved.kind === "graded");
    assert.deepEqual(moved.extent, { x: -2, z: -7, width: 20, depth: 20 });
    assert.ok(moved.relief.kind === "noise");
    assert.equal(moved.relief.seed, relief.seed);
    assert.ok(nclose(moved.relief.originX, 3, 1e-12));
    assert.ok(nclose(moved.relief.originZ, -2, 1e-12));
    assert.ok(nclose(moved.relief.mean, 5, 1e-12));
    assert.ok(
      nclose(moved.beds[0]!.height.originHeight, 2 + 4 - 0.1 * 3, 1e-12),
    );
    const before = prepareGradedGround(rule);
    const after = prepareGradedGround(moved);
    for (const [x, z] of [
      [0, 0],
      [4, 3],
      [-3, 1],
      [1, -4],
    ] as const)
      assert.ok(
        nclose(
          after.at(x + 3, z - 2).value,
          before.at(x, z).value + 4,
          1e-9,
        ),
      );
  });

  it("shifts a heightfield and refuses turned graded ground or a heightfield", (): void => {
    const heightfield: IAutoMovieHeightRule.IHeightfield = {
      kind: "heightfield",
      originX: 1,
      originZ: 2,
      spacingX: 1,
      spacingZ: 1,
      columns: 2,
      rows: 2,
      samples: [0, 1, 2, 3],
    };
    const current = floor({ height: heightfield });
    const placed = placeEnvironmentSpace(
      "yard",
      { id: "field", surfaces: [current], walkable: [] },
      frame({ x: 3, y: 4, z: -2 }, IDENTITY),
      () => assert.fail("no finding expected"),
    );
    assert.ok(placed !== null);
    const moved = placed.surfaces[0]!.height;
    assert.ok(moved !== undefined && moved.kind === "heightfield");
    assert.equal(moved.originX, 4);
    assert.equal(moved.originZ, 0);
    assert.deepEqual(moved.samples, [4, 5, 6, 7]);

    for (const height of [
      { ...heightfield, kind: "graded" as const } as unknown as IAutoMovieHeightRule,
      heightfield,
    ]) {
      const findings: IEnvironmentFinding[] = [];
      const refused = placeEnvironmentSpace(
        "yard",
        {
          id: "field",
          surfaces: [floor({ height })],
          walkable: [],
        },
        frame({ x: 0, y: 0, z: 0 }, QUARTER),
        (finding) => findings.push(finding),
      );
      assert.equal(refused, null);
      assert.deepEqual(
        findings.map(({ axis }) => axis),
        ["space.deck.height"],
      );
      assert.match(findings[0]!.reason, /lies along the world's axes/);
    }
  });

  it("refuses a tilted frame before placing any surface", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const turned = frame(
      { x: 0, y: 0, z: 0 },
      { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    );
    assert.equal(
      placeEnvironmentSpace(
        "yard",
        { id: "room", surfaces: [floor({})], walkable: [] },
        turned,
        (finding) => findings.push(finding),
      ),
      null,
    );
    assert.deepEqual(
      findings.map(({ axis }) => axis),
      ["space"],
    );
  });
});

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function frame(
  translation: IAutoMovieVector3,
  rotation: IAutoMovieTransform["rotation"],
): IAutoMovieTransform {
  return {
    translation,
    rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
}

function floor(rest: Partial<IAutoMovieSurface>): IAutoMovieSurface {
  return {
    id: "deck",
    kind: "floor",
    polygon: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 0, z: 1 },
      { x: 0, y: 0, z: 1 },
    ],
    ...(rest.height !== undefined || rest.anchor !== undefined
      ? {}
      : { anchor: { x: 0, y: 0, z: 0 } }),
    ...rest,
  } satisfies IAutoMovieSurface;
}
