import assert from "node:assert/strict";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanModeAMaster } from "./IHumanModeAMaster";
import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanModeBEvaluator } from "./IHumanModeBEvaluator";
import type { IHumanModeBResult } from "./IHumanModeBResult";
import { prepareHumanModeBEvaluator } from "./prepareHumanModeBEvaluator";
import { sampleHumanModeBBasis } from "./sampleHumanModeBBasis";

/** Build a synthetic open cylinder with configurable ring/side resolution. */
function buildSyntheticCylinder(params: {
  rings: number;
  sides: number;
  radius: number;
  height: number;
  owner: string;
}): {
  positions: number[];
  indices: number[];
  coordinates: number[];
  owners: readonly string[];
} {
  const positions: number[] = [];
  const coordinates: number[] = [];
  for (let r: number = 0; r < params.rings; ++r) {
    const t: number = params.rings > 1 ? r / (params.rings - 1) : 0;
    const y: number = t * params.height;
    for (let s: number = 0; s < params.sides; ++s) {
      const phi: number = (2 * Math.PI * s) / params.sides;
      positions.push(
        params.radius * Math.cos(phi),
        y,
        params.radius * Math.sin(phi),
      );
      coordinates.push(0, t, phi);
    }
  }
  const indices: number[] = [];
  for (let r: number = 0; r + 1 < params.rings; ++r) {
    for (let s: number = 0; s < params.sides; ++s) {
      const a: number = r * params.sides + s;
      const b: number = r * params.sides + ((s + 1) % params.sides);
      const c: number = a + params.sides;
      const d: number = b + params.sides;
      indices.push(a, c, b, b, c, d);
    }
  }
  return { positions, indices, coordinates, owners: [params.owner] };
}

describe("prepareHumanModeBEvaluator & sampleHumanModeBBasis (#5154)", () => {
  test("preserves bit-identical master positions at zero weights and satisfies exact linearity", () => {
    const masterPositions: Float64Array = new Float64Array([
      0.1, 0.2, 0.3,
      -0.4, 0.5, 0.6,
      0.7, -0.8, 0.9,
      -0.2, 1.1, -0.3,
    ]);
    const basis: IHumanModeBBasis = {
      vertexCount: 4,
      entries: [
        {
          name: "cheekWidth",
          indices: new Uint32Array([0, 2]),
          deltas: new Float32Array([
            0.01, 0.0, 0.02,
            -0.01, 0.005, 0.015,
          ]),
          jointDeltas: new Map<string, AutoMovieVector3Tuple>([
            ["eye", [0, 0, 2.5]],
          ]),
        },
        {
          name: "headHeight",
          indices: null,
          deltas: new Float32Array([
            0, 0.02, 0,
            0, 0.03, 0,
            0, 0.04, 0,
            0, 0.05, 0,
          ]),
          jointDeltas: new Map<string, AutoMovieVector3Tuple>([
            ["head", [0, 12.0, 0]],
            ["eye", [0, 12.0, 0]],
          ]),
        },
      ],
    };

    const evaluator: IHumanModeBEvaluator = prepareHumanModeBEvaluator(
      masterPositions,
      basis,
    );
    assert.deepEqual(evaluator.names, ["cheekWidth", "headHeight"]);

    // Exact zero-weight bit-identity.
    const zeroResult: IHumanModeBResult = evaluator.evaluate({
      cheekWidth: 0,
      headHeight: 0,
    });
    assert.equal(zeroResult.identity, true);
    assert.equal(zeroResult.jointOffsets.size, 0);
    for (let i: number = 0; i < masterPositions.length; ++i)
      assert.equal(Object.is(zeroResult.positions[i], masterPositions[i]), true);

    // Superposition: V(w1, w2) = V_0 + w1 B_1 + w2 B_2 with reused output buffer.
    const w1: number = 0.6;
    const w2: number = -0.25;
    const reused: Float64Array = new Float64Array(12);
    const linear: IHumanModeBResult = evaluator.evaluate(
      new Map<string, number>([
        ["cheekWidth", w1],
        ["headHeight", w2],
      ]),
      reused,
    );
    assert.strictEqual(linear.positions, reused);
    assert.equal(linear.identity, false);

    // Vertex 0 receives both sparse B_1[0] and dense B_2[0].
    assert.ok(Math.abs(reused[0]! - (0.1 + w1 * 0.01)) < 1e-7);
    assert.ok(Math.abs(reused[1]! - (0.2 + w2 * 0.02)) < 1e-7);
    assert.ok(Math.abs(reused[2]! - (0.3 + w1 * 0.02)) < 1e-7);
    // Vertex 1 receives only dense B_2[1].
    assert.ok(Math.abs(reused[3]! - -0.4) < 1e-7);
    assert.ok(Math.abs(reused[4]! - (0.5 + w2 * 0.03)) < 1e-7);
    // Linear joint offsets accumulate across components.
    const eyeOffset: AutoMovieVector3Tuple = linear.jointOffsets.get("eye")!;
    assert.ok(Math.abs(eyeOffset[0]) < 1e-9);
    assert.ok(Math.abs(eyeOffset[1] - w2 * 12.0) < 1e-9);
    assert.ok(Math.abs(eyeOffset[2] - w1 * 2.5) < 1e-9);

    // In-place additive apply on top of a shifted Mode-A base.
    const baseA: Float64Array = Float64Array.from(
      masterPositions,
      (x: number): number => x + 0.05,
    );
    const composed: IHumanModeBResult = evaluator.apply(
      baseA,
      { cheekWidth: 1.0 },
      baseA,
    );
    assert.strictEqual(composed.positions, baseA);
    assert.ok(Math.abs(baseA[0]! - (0.1 + 0.05 + 0.01)) < 1e-7);
    assert.ok(Math.abs(baseA[3]! - (-0.4 + 0.05)) < 1e-7);

    // GPU sparse morph target export matches basis components.
    const targets: IAutoMovieMeshMorphTarget[] = evaluator.toMorphTargets();
    assert.equal(targets.length, 2);
    assert.equal(targets[0]!.name, "cheekWidth");
    assert.deepEqual(Array.from(targets[0]!.indices!), [0, 2]);
    assert.equal(targets[1]!.name, "headHeight");
    assert.equal(targets[1]!.indices, undefined);
  });

  test("samples basis deltas across both identical and differing variant topologies via material coordinates", () => {
    const masterCyl = buildSyntheticCylinder({
      rings: 5,
      sides: 8,
      radius: 0.1,
      height: 0.4,
      owner: "face-wall",
    });
    const master: IHumanModeAMaster = {
      positions: masterCyl.positions,
      coordinates: masterCyl.coordinates,
      owners: masterCyl.owners,
    };
    const identityFrame = (yMm: number): IAutoMovieHumanSegmentFrame => ({
      origin: [0, yMm, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    });
    const masterFrames: Map<string, IAutoMovieHumanSegmentFrame> = new Map([
      ["head", identityFrame(1500)],
    ]);

    // Variant 1: identical topology, radius increased by +0.02 m at step = 2.0 -> delta = +0.01 m radially.
    const sameTopo = buildSyntheticCylinder({
      rings: 5,
      sides: 8,
      radius: 0.12,
      height: 0.4,
      owner: "face-wall",
    });

    // Variant 2: DIFFERENT topology (9 rings x 16 sides), height increased by +0.04 m at step = 1.0.
    const refinedTopo = buildSyntheticCylinder({
      rings: 9,
      sides: 16,
      radius: 0.1,
      height: 0.44,
      owner: "face-wall",
    });

    const basis: IHumanModeBBasis = sampleHumanModeBBasis(
      master,
      [
        {
          name: "radialExpand",
          step: 2.0,
          positions: sameTopo.positions,
          indices: sameTopo.indices,
          coordinates: sameTopo.coordinates,
          owners: sameTopo.owners,
          frames: new Map([["head", identityFrame(1510)]]),
        },
        {
          name: "axialStretch",
          step: 1.0,
          positions: refinedTopo.positions,
          indices: refinedTopo.indices,
          coordinates: refinedTopo.coordinates,
          owners: refinedTopo.owners,
          frames: new Map([["head", identityFrame(1540)]]),
        },
      ],
      { threshold: 1e-6, masterFrames },
    );

    assert.equal(basis.vertexCount, 40);
    assert.equal(basis.entries.length, 2);

    const evaluator: IHumanModeBEvaluator = prepareHumanModeBEvaluator(
      master.positions,
      basis,
    );
    const evaluated: IHumanModeBResult = evaluator.evaluate({
      radialExpand: 2.0,
      axialStretch: 1.0,
    });
    for (let v: number = 0; v < 40; ++v) {
      const t: number = master.coordinates[3 * v + 1]!;
      const phi: number = master.coordinates[3 * v + 2]!;
      const expectX: number = 0.12 * Math.cos(phi);
      const expectY: number = t * 0.44;
      const expectZ: number = 0.12 * Math.sin(phi);
      assert.ok(
        Math.abs(evaluated.positions[3 * v]! - expectX) < 1e-5,
        `vertex ${v} x`,
      );
      assert.ok(
        Math.abs(evaluated.positions[3 * v + 1]! - expectY) < 1e-5,
        `vertex ${v} y`,
      );
      assert.ok(
        Math.abs(evaluated.positions[3 * v + 2]! - expectZ) < 1e-5,
        `vertex ${v} z`,
      );
    }
    const headShift: AutoMovieVector3Tuple = evaluated.jointOffsets.get("head")!;
    assert.ok(Math.abs(headShift[1] - (10 + 40)) < 1e-9);
  });

  test("refuses malformed bases, unknown weights and zero sampling steps", () => {
    const masterPositions: Float64Array = new Float64Array([0, 0, 0, 1, 0, 0]);
    assert.throws(
      () =>
        prepareHumanModeBEvaluator(masterPositions, {
          vertexCount: 3,
          entries: [],
        }),
      /vertexCount/,
    );
    assert.throws(
      () =>
        prepareHumanModeBEvaluator(masterPositions, {
          vertexCount: 2,
          entries: [
            { name: "dup", indices: new Uint32Array([0]), deltas: new Float32Array(3) },
            { name: "dup", indices: new Uint32Array([1]), deltas: new Float32Array(3) },
          ],
        }),
      /duplicate/,
    );
    assert.throws(
      () =>
        prepareHumanModeBEvaluator(masterPositions, {
          vertexCount: 2,
          entries: [
            {
              name: "unsorted",
              indices: new Uint32Array([1, 0]),
              deltas: new Float32Array(6),
            },
          ],
        }),
      /ascending/,
    );
    const valid: IHumanModeBEvaluator = prepareHumanModeBEvaluator(
      masterPositions,
      { vertexCount: 2, entries: [] },
    );
    assert.throws(() => valid.evaluate({ missing: 1 }), /unknown component/);
    assert.throws(
      () =>
        sampleHumanModeBBasis(
          {
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
            coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0],
            owners: ["a"],
          },
          [
            {
              name: "zeroStep",
              step: 0,
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
              indices: [0, 1, 2],
              coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0],
              owners: ["a"],
            },
          ],
        ),
      /non-zero step/,
    );
  });
});
