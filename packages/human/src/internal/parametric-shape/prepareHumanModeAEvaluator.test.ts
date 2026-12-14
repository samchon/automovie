import assert from "node:assert/strict";

import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { humanNativeScaleProfileCreate } from "../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import type { IHumanModeAMaster } from "./IHumanModeAMaster";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanShapeScatter } from "./IHumanShapeScatter";
import { prepareHumanModeAEvaluator } from "./prepareHumanModeAEvaluator";

/** One full turn in radians. */
const TURN: number = 2 * Math.PI;

/**
 * One synthetic family axis: a straight vertical path descending at `speed`
 * millimetres per station millimetre, whose section frame rotates about the
 * tangent at `twist` radians per station millimetre. `u x v` then equals the
 * descending tangent, as on the human wall families. Millimetres; pure
 * synthetic constants, no specimen values.
 */
function syntheticAxis(parameters: {
  speed: number;
  twist: number;
  origin: [number, number, number];
}): IAutoMovieViewAxis.IAxis {
  return {
    at: (station: number): IAutoMovieLoftSectionFrame => {
      const cosine: number = Math.cos(parameters.twist * station);
      const sine: number = Math.sin(parameters.twist * station);
      return {
        origin: [
          parameters.origin[0],
          parameters.origin[1] - parameters.speed * station,
          parameters.origin[2],
        ],
        u: [cosine, 0, -sine],
        v: [sine, 0, cosine],
      };
    },
  };
}

/** The closed form the evaluator must reproduce: o + du u + dv v + dw (u x v). */
function pointOn(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
  du: number,
  dv: number,
  dw: number,
): [number, number, number] {
  const frame: IAutoMovieLoftSectionFrame = axis.at(station);
  const [ux, uy, uz]: [number, number, number] = frame.u;
  const [vx, vy, vz]: [number, number, number] = frame.v;
  const wx: number = uy * vz - uz * vy;
  const wy: number = uz * vx - ux * vz;
  const wz: number = ux * vy - uy * vx;
  return [
    frame.origin[0] + du * ux + dv * vx + dw * wx,
    frame.origin[1] + du * uy + dv * vy + dw * wy,
    frame.origin[2] + du * uz + dv * vz + dw * wz,
  ];
}

/** One vertex declaration in the reference bake's section coordinates, mm. */
interface IVertexSeed {
  owner: number;
  station: number;
  phase: number;
  du: number;
  dv: number;
  dw: number;
}

/**
 * Bake a master exactly as the skin preparation does: positions in metres on
 * each owner's reference axis, and per owner the station normalized into
 * [0, 1] over the owner's observed material domain, with a degenerate domain
 * normalized to zero.
 */
function bakeMaster(
  ownerNames: readonly string[],
  referenceAxes: readonly IAutoMovieViewAxis.IAxis[],
  seeds: readonly IVertexSeed[],
): { master: IHumanModeAMaster; domains: { minimum: number; maximum: number }[] } {
  const positions: number[] = [];
  for (const seed of seeds) {
    const point: [number, number, number] = pointOn(
      referenceAxes[seed.owner]!,
      seed.station,
      seed.du,
      seed.dv,
      seed.dw,
    );
    positions.push(point[0] / 1000, point[1] / 1000, point[2] / 1000);
  }
  const domains: { minimum: number; maximum: number }[] = [];
  for (let owner: number = 0; owner < ownerNames.length; ++owner) {
    const stations: number[] = seeds
      .filter((seed: IVertexSeed): boolean => seed.owner === owner)
      .map((seed: IVertexSeed): number => seed.station);
    if (stations.length === 0) {
      domains.push({ minimum: 0, maximum: 0 });
      continue;
    }
    domains.push({
      minimum: Math.min(...stations),
      maximum: Math.max(...stations),
    });
  }
  const coordinates: number[] = [];
  for (const seed of seeds) {
    const domain = domains[seed.owner]!;
    const span: number = domain.maximum - domain.minimum;
    coordinates.push(
      seed.owner,
      span > 1e-9 ? (seed.station - domain.minimum) / span : 0,
      seed.phase,
    );
  }
  return {
    master: {
      positions,
      coordinates,
      owners: ownerNames,
    },
    domains,
  };
}

/** Millimetre distance between a metres-packed scatter row and a mm truth row. */
function millimetreError(
  positions: Float64Array,
  row: number,
  truth: [number, number, number],
): number {
  return Math.max(
    Math.abs(positions[3 * row]! * 1000 - truth[0]),
    Math.abs(positions[3 * row + 1]! * 1000 - truth[1]),
    Math.abs(positions[3 * row + 2]! * 1000 - truth[2]),
  );
}

describe("prepareHumanModeAEvaluator", () => {
  // Two served wall owners plus one unserved port band; station spans,
  // chart coordinates and phases are round synthetic values.
  const OWNER_NAMES: readonly string[] = ["wall-twist", "wall-straight", "port-band"];
  const REFERENCE_TWIST: IAutoMovieViewAxis.IAxis = syntheticAxis({
    speed: 0.94,
    twist: 0.0016,
    origin: [12, 1450, -7],
  });
  const REFERENCE_STRAIGHT: IAutoMovieViewAxis.IAxis = syntheticAxis({
    speed: 1.02,
    twist: 0,
    origin: [180, 960, 30],
  });
  const SEEDS: readonly IVertexSeed[] = [
    // wall-twist: stations 100..400, mixed phases, nonzero out-of-plane remainder on one row
    { owner: 0, station: 100, phase: 0.3, du: 41, dv: -18, dw: 0 },
    { owner: 0, station: 180, phase: 2.1, du: -26, dv: 33, dw: 0 },
    { owner: 0, station: 200, phase: 5.8, du: 30, dv: 12, dw: 0 },
    { owner: 0, station: 200, phase: 0.4, du: -8, dv: -44, dw: 0 },
    { owner: 0, station: 200, phase: 3.2, du: 55, dv: 6, dw: 0 },
    { owner: 0, station: 250, phase: 1.1, du: 12, dv: 27, dw: 1.5 },
    { owner: 0, station: 320, phase: 4.4, du: -35, dv: -9, dw: 0 },
    { owner: 0, station: 400, phase: 0.9, du: 18, dv: 40, dw: 0 },
    // wall-straight: stations 40..240
    { owner: 1, station: 40, phase: 1.9, du: 22, dv: -31, dw: -0.75 },
    { owner: 1, station: 140, phase: 5.0, du: -15, dv: 24, dw: 0 },
    { owner: 1, station: 240, phase: 2.8, du: 38, dv: 14, dw: 0 },
    // port-band: unserved owner rows
    { owner: 2, station: 10, phase: 0.1, du: 5, dv: 5, dw: 0 },
    { owner: 2, station: 30, phase: 2.2, du: -6, dv: 8, dw: 0 },
  ];

  function freshBake() {
    return bakeMaster(
      OWNER_NAMES,
      [REFERENCE_TWIST, REFERENCE_STRAIGHT, REFERENCE_STRAIGHT],
      SEEDS,
    );
  }

  function freshSpecs(
    domains: { minimum: number; maximum: number }[],
    exclusions?: IHumanModeAOwnerSpec["exclusions"],
  ): Map<string, IHumanModeAOwnerSpec> {
    return new Map<string, IHumanModeAOwnerSpec>([
      [
        "wall-twist",
        { reference: REFERENCE_TWIST, domain: domains[0]!, exclusions },
      ],
      [
        "wall-straight",
        { reference: REFERENCE_STRAIGHT, domain: domains[1]! },
      ],
    ]);
  }

  test("reproduces the closed form exactly under person axes and scales", () => {
    const bake = freshBake();
    const evaluator = prepareHumanModeAEvaluator(
      bake.master,
      freshSpecs(bake.domains),
    );

    // Person axes: rotated, translated and re-sped relative to the reference.
    const personTwist: IAutoMovieViewAxis.IAxis = syntheticAxis({
      speed: 0.87,
      twist: 0.0021,
      origin: [9, 1428, -11],
    });
    const personStraight: IAutoMovieViewAxis.IAxis = syntheticAxis({
      speed: 1.05,
      twist: 0.0012,
      origin: [176, 952, 34],
    });
    const scaleTwist = humanNativeScaleProfileCreate([
      [120, [1.06, 0.94]],
      [220, [1.02, 1.03]],
      [360, [0.97, 1.08]],
    ]);
    const scaleStraight = humanNativeScaleProfileCreate([
      [60, [1.1, 0.9]],
      [200, [0.95, 1.05]],
    ]);

    const scatter: IHumanShapeScatter = evaluator.evaluate({
      owners: new Map([
        ["wall-twist", { axis: personTwist, scale: scaleTwist }],
        ["wall-straight", { axis: personStraight, scale: scaleStraight }],
      ]),
    });

    assert.deepEqual([...scatter.vertices], [...evaluator.vertices]);
    // No exclusions here: every wall vertex is served, and the bake keeps
    // seed order, so a scatter index is the seed index.
    assert.equal(scatter.vertices.length, 11);
    for (let row: number = 0; row < scatter.vertices.length; ++row) {
      const seed: IVertexSeed = SEEDS[scatter.vertices[row]!]!;
      const person =
        seed.owner === 0
          ? { axis: personTwist, scale: scaleTwist }
          : { axis: personStraight, scale: scaleStraight };
      const [a, b]: AutoMovieVector2Tuple = person.scale(seed.station);
      const truth: [number, number, number] = pointOn(
        person.axis,
        seed.station,
        a * seed.du,
        b * seed.dv,
        seed.dw,
      );
      // Well under a nanometre: inversion and decomposition noise only.
      assert.ok(
        millimetreError(scatter.positions, row, truth) < 1e-9,
        `vertex ${scatter.vertices[row]} must match the closed form`,
      );
    }
  });

  test("inverts stations exactly through axes whose origin moves with station", () => {
    const bake = freshBake();
    const evaluator = prepareHumanModeAEvaluator(
      bake.master,
      freshSpecs(bake.domains),
    );
    // A fast origin drift of 0.98 mm per mm: any station inversion error is
    // amplified one-for-one into a position error.
    const drift: IAutoMovieViewAxis.IAxis = syntheticAxis({
      speed: 0.98,
      twist: 0.0016,
      origin: [12, 1450, -7],
    });
    const unityTwist = humanNativeScaleProfileCreate([
      [100, [1, 1]],
      [400, [1, 1]],
    ]);
    const unityStraight = humanNativeScaleProfileCreate([
      [40, [1, 1]],
      [240, [1, 1]],
    ]);
    const scatter: IHumanShapeScatter = evaluator.evaluate({
      owners: new Map([
        ["wall-twist", { axis: drift, scale: unityTwist }],
        ["wall-straight", { axis: REFERENCE_STRAIGHT, scale: unityStraight }],
      ]),
    });
    for (let row: number = 0; row < scatter.vertices.length; ++row) {
      const seed: IVertexSeed = SEEDS[scatter.vertices[row]!]!;
      if (seed.owner !== 0) continue;
      const truth: [number, number, number] = pointOn(
        drift,
        seed.station,
        seed.du,
        seed.dv,
        seed.dw,
      );
      assert.ok(
        millimetreError(scatter.positions, row, truth) < 1e-9,
        "the inverted station must place the origin on the drifting axis",
      );
    }
  });

  test("copies master positions bit-identically at the identity update", () => {
    const bake = freshBake();
    const evaluator = prepareHumanModeAEvaluator(
      bake.master,
      freshSpecs(bake.domains),
    );
    const unityTwist = humanNativeScaleProfileCreate([
      [100, [1, 1]],
      [400, [1, 1]],
    ]);
    const unityStraight = humanNativeScaleProfileCreate([
      [40, [1, 1]],
      [240, [1, 1]],
    ]);
    const scatter: IHumanShapeScatter = evaluator.evaluate({
      owners: new Map([
        ["wall-twist", { axis: REFERENCE_TWIST, scale: unityTwist }],
        ["wall-straight", { axis: REFERENCE_STRAIGHT, scale: unityStraight }],
      ]),
    });
    for (let row: number = 0; row < scatter.vertices.length; ++row) {
      const vertex: number = scatter.vertices[row]!;
      for (let axis: number = 0; axis < 3; ++axis)
        assert.equal(
          scatter.positions[3 * row + axis],
          bake.master.positions[3 * vertex + axis],
        );
    }
  });

  test("excludes relief windows, reports coverage and honours wrapped phases", () => {
    const bake = freshBake();
    // Wall-twist relief window: stations [150, 260], phases wrapped across
    // zero turn from 5.5 to 1.2 (width one wrap of 1.2 - 5.5).
    const evaluator = prepareHumanModeAEvaluator(
      bake.master,
      freshSpecs(bake.domains, [
        { stations: { start: 150, end: 260 }, phases: { start: 5.5, end: 1.2 } },
      ]),
    );

    // Seeds 2 (phase 5.8), 3 (phase 0.4) and 5 (phase 1.1, station 250) sit
    // inside the wrapped width; seeds 1 (phase 2.1) and 4 (phase 3.2) are past
    // it; seeds outside the stations band or on other owners are unaffected.
    const expectedExcluded: number[] = [2, 3, 5];
    for (let vertex: number = 0; vertex < SEEDS.length; ++vertex) {
      const seed: IVertexSeed = SEEDS[vertex]!;
      const expectCovered: boolean =
        seed.owner < 2 && !expectedExcluded.includes(vertex);
      assert.equal(evaluator.covers(vertex), expectCovered, `vertex ${vertex}`);
    }

    const twistCoverage = evaluator.coverage.get("wall-twist")!;
    assert.deepEqual(twistCoverage, {
      vertices: 8,
      covered: 5,
      excluded: 3,
      served: true,
    });
    const straightCoverage = evaluator.coverage.get("wall-straight")!;
    assert.deepEqual(straightCoverage, {
      vertices: 3,
      covered: 3,
      excluded: 0,
      served: true,
    });
    const bandCoverage = evaluator.coverage.get("port-band")!;
    assert.deepEqual(bandCoverage, {
      vertices: 2,
      covered: 0,
      excluded: 0,
      served: false,
      reason: "unmapped-owner",
    });
    assert.equal(evaluator.covered, 8);
    assert.deepEqual(
      [...evaluator.vertices],
      [0, 1, 4, 6, 7, 8, 9, 10],
    );

    // A whole-turn width excludes every phase inside the stations band.
    const fullTurn = prepareHumanModeAEvaluator(
      bake.master,
      freshSpecs(bake.domains, [
        {
          stations: { start: 100, end: 400 },
          phases: { start: 0.7, end: 0.7 + TURN },
        },
      ]),
    );
    assert.equal(fullTurn.coverage.get("wall-twist")!.covered, 0);
  });

  test("admits degenerate domains as the bake normalizes them", () => {
    const seeds: readonly IVertexSeed[] = [
      { owner: 0, station: 200, phase: 1.0, du: 30, dv: 20, dw: 0 },
      { owner: 0, station: 200, phase: 4.0, du: -25, dv: 35, dw: 0 },
    ];
    const bake = bakeMaster(["wall-flat"], [REFERENCE_TWIST], seeds);
    const evaluator = prepareHumanModeAEvaluator(
      bake.master,
      new Map<string, IHumanModeAOwnerSpec>([
        [
          "wall-flat",
          { reference: REFERENCE_TWIST, domain: bake.domains[0]! },
        ],
      ]),
    );
    assert.equal(evaluator.covered, 2);
    const person: IAutoMovieViewAxis.IAxis = syntheticAxis({
      speed: 0.9,
      twist: 0.002,
      origin: [10, 1440, -9],
    });
    const scale = humanNativeScaleProfileCreate([[150, [1.04, 0.96]]]);
    const scatter: IHumanShapeScatter = evaluator.evaluate({
      owners: new Map([["wall-flat", { axis: person, scale }]]),
    });
    for (let row: number = 0; row < 2; ++row) {
      const seed: IVertexSeed = seeds[row]!;
      const [a, b]: AutoMovieVector2Tuple = scale(seed.station);
      const truth: [number, number, number] = pointOn(
        person,
        seed.station,
        a * seed.du,
        b * seed.dv,
        seed.dw,
      );
      assert.ok(millimetreError(scatter.positions, row, truth) < 1e-9);
    }
  });

  test("refuses malformed masters, wrong key sets and nonpositive scales", () => {
    const bake = freshBake();
    assert.throws(() =>
      prepareHumanModeAEvaluator(
        { positions: [0, 1], coordinates: bake.master.coordinates, owners: OWNER_NAMES },
        freshSpecs(bake.domains),
      ),
    );
    assert.throws(() =>
      prepareHumanModeAEvaluator(
        { positions: bake.master.positions, coordinates: [0, 1, 2], owners: OWNER_NAMES },
        freshSpecs(bake.domains),
      ),
    );
    const badStation: IHumanModeAMaster = {
      positions: bake.master.positions,
      coordinates: Array.from(
        bake.master.coordinates,
        (x: number, k: number): number => (k === 1 ? -0.5 : x),
      ),
      owners: OWNER_NAMES,
    };
    assert.throws(() =>
      prepareHumanModeAEvaluator(badStation, freshSpecs(bake.domains)),
    );
    assert.throws(() =>
      prepareHumanModeAEvaluator(
        bake.master,
        new Map<string, IHumanModeAOwnerSpec>([
          [
            "wall-inverted",
            {
              reference: REFERENCE_TWIST,
              domain: { minimum: 300, maximum: 100 },
            },
          ],
        ]),
      ),
    );

    const evaluator = prepareHumanModeAEvaluator(
      bake.master,
      freshSpecs(bake.domains),
    );
    const unityTwist = humanNativeScaleProfileCreate([
      [100, [1, 1]],
      [400, [1, 1]],
    ]);
    const unityStraight = humanNativeScaleProfileCreate([
      [40, [1, 1]],
      [240, [1, 1]],
    ]);
    // Missing a served owner.
    assert.throws(() =>
      evaluator.evaluate({
        owners: new Map([
          ["wall-twist", { axis: REFERENCE_TWIST, scale: unityTwist }],
        ]),
      }),
    );
    // An unknown owner key.
    assert.throws(() =>
      evaluator.evaluate({
        owners: new Map([
          ["wall-twist", { axis: REFERENCE_TWIST, scale: unityTwist }],
          ["wall-straight", { axis: REFERENCE_STRAIGHT, scale: unityStraight }],
          ["stranger", { axis: REFERENCE_TWIST, scale: unityTwist }],
        ]),
      }),
    );
    // A nonpositive scale at evaluation.
    assert.throws(() =>
      evaluator.evaluate({
        owners: new Map([
          [
            "wall-twist",
            {
              axis: REFERENCE_TWIST,
              scale: (): AutoMovieVector2Tuple => [1, -0.5],
            },
          ],
          ["wall-straight", { axis: REFERENCE_STRAIGHT, scale: unityStraight }],
        ]),
      }),
    );
  });
});
