import { nclose, throwsError, vclose } from "@automovie/config";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanSegmentFrameMultiplyVector } from "../../kinematics/segment-frame/humanSegmentFrameMultiplyVector";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { createHumanSkinNeutralTarget } from "../../native-body/placement/createHumanSkinNeutralTarget";
import type { IHumanNeutralThumbParams } from "./IHumanNeutralThumbParams";
import { humanMinimalArcRotation } from "./humanMinimalArcRotation";
import { solveHumanNeutralThumbRotation } from "./solveHumanNeutralThumbRotation";

const IDENTITY: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

function toVec3(v: AutoMovieVector3Tuple): {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} {
  return { x: v[0], y: v[1], z: v[2] };
}

function determinant3(m: AutoMovieMatrix3Tuple): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function assertOrthogonalSO3(m: AutoMovieMatrix3Tuple): void {
  assert.ok(nclose(determinant3(m), 1, 1e-12));
  for (let i: number = 0; i < 3; ++i) {
    for (let j: number = 0; j < 3; ++j) {
      let dot: number = 0;
      for (let k: number = 0; k < 3; ++k) dot += m[k]![i]! * m[k]![j]!;
      assert.ok(nclose(dot, i === j ? 1 : 0, 1e-12));
    }
  }
}

/** Build a straight circular conic cylinder loft between `start` and `end`. */
function syntheticCylinder(
  name: string,
  centres: AutoMovieVector3Tuple[],
  knots: number[],
  radiusMm: number,
  up: AutoMovieVector3Tuple,
): IAutoMovieHumanConicLoft.IFamily {
  const circle: number = Math.SQRT2 - 1;
  return {
    name,
    centres,
    halves:
      centres.length > 2
        ? Array.from({ length: centres.length - 2 }, (): number => 2)
        : [],
    up,
    layout: humanConicSectionLimb(0),
    knots,
    values: [
      knots.map((): number => radiusMm),
      knots.map((): number => 0),
      knots.map((): number => 0),
      knots.map((): number => radiusMm),
      knots.map((): number => -radiusMm),
      knots.map((): number => 0),
      knots.map((): number => 0),
      knots.map((): number => -radiusMm),
      knots.map((): number => circle),
      knots.map((): number => circle),
      knots.map((): number => circle),
      knots.map((): number => circle),
    ],
  };
}

const DEFAULT_TEST_PARAMS: IHumanNeutralThumbParams = {
  footToleranceMm: 1e-6,
  clearanceMm: 0,
  thumbDigitName: "synthetic.thumb",
  handFrameName: "hand",
  thumbFrameName: "thumb.metacarpal",
};

describe("humanMinimalArcRotation", () => {
  test("produces exact roll-free SO(3) geodesic rotations across aligned, oblique, and antiparallel axes", () => {
    const pairs: readonly (readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ])[] = [
      [
        [0, 1, 0],
        [0, 1, 0],
      ],
      [
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        humanSegmentFrameUnit([1, 2, 0.5]),
        humanSegmentFrameUnit([-0.3, 1, 0.8]),
      ],
      [
        [0, 1, 0],
        [0, -1, 0],
      ],
      [
        [0, 0, 1],
        [0, 0, -1],
      ],
    ];

    for (const [a, b] of pairs) {
      const r: AutoMovieMatrix3Tuple = humanMinimalArcRotation(a, b);
      assertOrthogonalSO3(r);
      const mapped: AutoMovieVector3Tuple = humanSegmentFrameMultiplyVector(
        r,
        a,
      );
      assert.ok(vclose(toVec3(mapped), toVec3(b), 1e-12));
    }

    // Zero axial roll: rotation axis a x b is strictly invariant.
    const a: AutoMovieVector3Tuple = humanSegmentFrameUnit([1, 1, 0]);
    const b: AutoMovieVector3Tuple = [0, 1, 0];
    const r: AutoMovieMatrix3Tuple = humanMinimalArcRotation(a, b);
    const axis: AutoMovieVector3Tuple = [0, 0, 1];
    assert.ok(
      vclose(
        toVec3(humanSegmentFrameMultiplyVector(r, axis)),
        toVec3(axis),
        1e-12,
      ),
    );
  });

  test("satisfies exact bilateral mirror equivariance across the z = 0 median plane", () => {
    function mirror(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      return [v[0], v[1], -v[2]];
    }
    const a: AutoMovieVector3Tuple = humanSegmentFrameUnit([0.4, 0.8, 0.3]);
    const b: AutoMovieVector3Tuple = humanSegmentFrameUnit([0.1, 0.9, -0.2]);
    const probe: AutoMovieVector3Tuple = [0.2, -0.5, 0.7];

    const rLeft: AutoMovieMatrix3Tuple = humanMinimalArcRotation(a, b);
    const rRight: AutoMovieMatrix3Tuple = humanMinimalArcRotation(
      mirror(a),
      mirror(b),
    );
    const mirroredLeftImage: AutoMovieVector3Tuple = mirror(
      humanSegmentFrameMultiplyVector(rLeft, probe),
    );
    const rightMirroredImage: AutoMovieVector3Tuple =
      humanSegmentFrameMultiplyVector(rRight, mirror(probe));
    assert.ok(
      vclose(toVec3(mirroredLeftImage), toVec3(rightMirroredImage), 1e-12),
    );
  });
});

describe("solveHumanNeutralThumbRotation", () => {
  test("adducts completely to the index axis when clear, stops at skin contact when obstructed, and increases abduction with clearanceMm", () => {
    // Hand cylinder along +Y with radius 15 mm.
    const handFamily: IAutoMovieHumanConicLoft.IFamily = syntheticCylinder(
      "hand",
      [
        [0, 0, 0],
        [0, 80, 0],
      ],
      [0, 40, 80],
      15,
      [1, 0, 0],
    );
    const handFrame: IAutoMovieHumanSegmentFrame = {
      origin: [0, 0, 0],
      axes: IDENTITY,
    };

    const refDir: AutoMovieVector3Tuple = humanSegmentFrameUnit([1, 1, 0]);
    const thumbPerp: AutoMovieVector3Tuple = humanSegmentFrameUnit([1, -1, 0]);
    const thumbFrame: IAutoMovieHumanSegmentFrame = {
      origin: [0, 0, 0],
      axes: [thumbPerp, refDir, [0, 0, 1]],
    };

    function buildThumbAt(
      cmcX: number,
    ): IAutoMovieHumanConicLoft.IFamily {
      const cmc: AutoMovieVector3Tuple = [cmcX, 10, 0];
      const mcp: AutoMovieVector3Tuple = [
        cmc[0] + 20 * refDir[0],
        cmc[1] + 20 * refDir[1],
        0,
      ];
      const tip: AutoMovieVector3Tuple = [
        cmc[0] + 50 * refDir[0],
        cmc[1] + 50 * refDir[1],
        0,
      ];
      return syntheticCylinder(
        "synthetic.thumb",
        [cmc, mcp, tip],
        [0, 20, 35, 50],
        6,
        [0, 0, 1],
      );
    }

    // Case 1: CMC at x = 30 > R_hand (15) + R_thumb (6) = 21 => completely clear even fully adducted.
    const clearThumb: IAutoMovieHumanConicLoft.IFamily = buildThumbAt(30);
    const rClear: AutoMovieMatrix3Tuple = solveHumanNeutralThumbRotation({
      thumbFamily: clearThumb,
      handFamily,
      handFrame,
      thumbFrame,
      landmarks: {
        cmcOrigin: [30, 10, 0],
        mcpOrigin: [30 + 20 * refDir[0], 10 + 20 * refDir[1], 0],
        handOrigin: [0, 0, 0],
        indexMcpOrigin: [0, 80, 0],
      },
      layerPitchMm: 5,
      params: DEFAULT_TEST_PARAMS,
    });
    assertOrthogonalSO3(rClear);
    // Column 1 of A_thumb is refDir, so column 1 of A_hand^T * R * A_thumb equals solved axis in hand frame.
    const solvedClearAxis: AutoMovieVector3Tuple = [
      rClear[0][1],
      rClear[1][1],
      rClear[2][1],
    ];
    assert.ok(vclose(toVec3(solvedClearAxis), toVec3([0, 1, 0]), 1e-4));

    // The index ray (3, 4, 0) stays clear over its entire sweep because
    // the thumb moves away from the hand. No shoulder frames are provided.
    const target: (name: string) => AutoMovieMatrix3Tuple =
      createHumanSkinNeutralTarget(
        {
          frames: new Map([
            ["palm", handFrame],
            ["cmc", thumbFrame],
          ]),
          body: {
            hand: handFamily,
            arm: handFamily,
            leg: handFamily,
            trunk: handFamily,
          },
          digits: [{ family: clearThumb, limb: "arm" }],
        },
        {
          chain: [],
          paths: {},
          directions: {},
          points: {
            thumb1: { frame: "palm", local: [30, 10, 0] },
            thumb2: {
              frame: "palm",
              local: [30 + 20 * refDir[0], 10 + 20 * refDir[1], 0],
            },
            hand: { frame: "palm", local: [0, 0, 0] },
            index1: { frame: "palm", local: [30, 40, 0] },
          },
        },
        ["cmc", "humerus"],
        5,
        { ...DEFAULT_TEST_PARAMS, handFrameName: "palm", thumbFrameName: "cmc" },
        { ringPhases: 8, depthBinMm: 1, forwardBinMm: 1, clearanceGapMm: 0 },
      );
    const rotation: AutoMovieMatrix3Tuple = target("cmc");
    assert.strictEqual(target("cmc"), rotation);
    // At full clearance the first candidate is exact in direction. The
    // unit-vector budget covers normalizations, arc and frame products.
    assert.ok(vclose(
      toVec3([rotation[0][1], rotation[1][1], rotation[2][1]]),
      toVec3([0.6, 0.8, 0]),
      64 * Number.EPSILON,
    ));

    // Case 2: CMC at x = 16 < 21 => must hold positive abduction away from +Y to clear the hand.
    const closeThumb: IAutoMovieHumanConicLoft.IFamily = buildThumbAt(16);
    function solveClose(clearanceMm: number): AutoMovieVector3Tuple {
      const r: AutoMovieMatrix3Tuple = solveHumanNeutralThumbRotation({
        thumbFamily: closeThumb,
        handFamily,
        handFrame,
        thumbFrame,
        landmarks: {
          cmcOrigin: [16, 10, 0],
          mcpOrigin: [16 + 20 * refDir[0], 10 + 20 * refDir[1], 0],
          handOrigin: [0, 0, 0],
          indexMcpOrigin: [0, 80, 0],
        },
        layerPitchMm: 5,
        params: { ...DEFAULT_TEST_PARAMS, clearanceMm },
      });
      assertOrthogonalSO3(r);
      return [r[0][1], r[1][1], r[2][1]];
    }
    const axis0: AutoMovieVector3Tuple = solveClose(0);
    const axis4: AutoMovieVector3Tuple = solveClose(4);
    // Both remain strictly abducted from +Y (x > 0), and larger clearance requires strictly wider abduction.
    assert.ok(axis0[0] > 0.05 && axis0[1] > 0.7);
    assert.ok(axis4[0] > axis0[0] + 0.02);
  });

  test("refuses non-positive layerPitchMm, footToleranceMm, or negative clearanceMm", () => {
    const cyl: IAutoMovieHumanConicLoft.IFamily = syntheticCylinder(
      "synthetic.thumb",
      [
        [20, 0, 0],
        [20, 40, 0],
      ],
      [0, 20, 40],
      5,
      [0, 0, 1],
    );
    const frame: IAutoMovieHumanSegmentFrame = {
      origin: [0, 0, 0],
      axes: IDENTITY,
    };
    const baseInput: Parameters<typeof solveHumanNeutralThumbRotation>[0] = {
      thumbFamily: cyl,
      handFamily: cyl,
      handFrame: frame,
      thumbFrame: frame,
      landmarks: {
        cmcOrigin: [20, 0, 0] as AutoMovieVector3Tuple,
        mcpOrigin: [20, 20, 0] as AutoMovieVector3Tuple,
        handOrigin: [0, 0, 0] as AutoMovieVector3Tuple,
        indexMcpOrigin: [0, 40, 0] as AutoMovieVector3Tuple,
      },
      layerPitchMm: 4,
      params: DEFAULT_TEST_PARAMS,
    };
    for (const invalid of [NaN, Infinity]) {
      assert.throws(
        () => solveHumanNeutralThumbRotation({ ...baseInput, layerPitchMm: invalid }),
        /layerPitchMm/u,
      );
      for (const key of ["footToleranceMm", "clearanceMm"] as const)
        assert.throws(
          () => solveHumanNeutralThumbRotation({
            ...baseInput,
            params: { ...DEFAULT_TEST_PARAMS, [key]: invalid },
          }),
          new RegExp(key),
        );
    }
    assert.ok(
      throwsError(
        () => solveHumanNeutralThumbRotation({ ...baseInput, layerPitchMm: 0 }),
        "layerPitchMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          solveHumanNeutralThumbRotation({
            ...baseInput,
            params: { ...DEFAULT_TEST_PARAMS, footToleranceMm: 0 },
          }),
        "footToleranceMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          solveHumanNeutralThumbRotation({
            ...baseInput,
            params: { ...DEFAULT_TEST_PARAMS, clearanceMm: -0.5 },
          }),
        "clearanceMm",
      ),
    );
  });
});
