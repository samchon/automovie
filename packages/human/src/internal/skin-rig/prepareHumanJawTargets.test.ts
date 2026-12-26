import assert from "node:assert/strict";

import { describe, test } from "vitest";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import type { IHumanJawRig } from "./IHumanJawRig";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_LIP_OPENING } from "./HUMAN_LIP_OPENING";
import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";

/** Compare each entry in the original physical units. */
function near(
  actual: readonly number[],
  expected: readonly number[],
  tolerance: number,
): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void => {
    assert.ok(Math.abs(value - expected[i]!) <= tolerance,
      `component ${i} differs by ${value - expected[i]!}, tolerance ${tolerance}`);
  });
}

/** A turn by `degrees` about the unit `axis`. */
const turn = (
  axis: readonly [number, number, number],
  degrees: number,
): AutoMovieQuaternionTuple => {
  const half: number = (degrees * Math.PI) / 360;
  const sine: number = AutoMovieGeometryMath.sin(half);
  return [
    axis[0] * sine,
    axis[1] * sine,
    axis[2] * sine,
    AutoMovieGeometryMath.cos(half),
  ];
};

/** The rotation matrix of a unit quaternion, row-major. */
const matrix = (q: AutoMovieQuaternionTuple): number[] => {
  const [x, y, z, w] = q;
  return [
    1 - 2 * (y * y + z * z),
    2 * (x * y - z * w),
    2 * (x * z + y * w),
    2 * (x * y + z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z - x * w),
    2 * (x * z - y * w),
    2 * (y * z + x * w),
    1 - 2 * (x * x + y * y),
  ];
};

const apply = (m: readonly number[], p: readonly number[]): number[] =>
  [0, 1, 2].map(
    (a: number): number =>
      m[3 * a]! * p[0]! + m[3 * a + 1]! * p[1]! + m[3 * a + 2]! * p[2]!,
  );

/** The target's shift at a vertex, zero where it lists none. */
const shiftOf = (target: IAutoMovieMeshMorphTarget, v: number): number[] => {
  const r: number = target.indices!.indexOf(v);
  return r === -1
    ? [0, 0, 0]
    : [0, 1, 2].map((a: number): number => target.positions[3 * r + a]!);
};

/** Store a shift as a sparse target, without normals. */
const shape = (
  shift: Float64Array,
  moved: readonly number[],
): { indices: number[]; positions: number[]; normals: number[] } => ({
  indices: [...moved],
  positions: moved.flatMap((v: number): number[] => [
    shift[3 * v]!,
    shift[3 * v + 1]!,
    shift[3 * v + 2]!,
  ]),
  normals: moved.flatMap((): number[] => [0, 0, 0]),
});

const PIVOT: [number, number, number] = [0.01, 1.52, 0];
const SIDE: AutoMovieQuaternionTuple = turn([0.6, 0.8, 0], 6);
const OPEN: AutoMovieQuaternionTuple = turn([0, 0, -1], 20);
const JAW: Pick<IHumanJawRig, "pivot" | "flexionLimit" | "channels"> = {
  pivot: PIVOT,
  flexionLimit: 32,
  channels: [
    {
      channel: "jawOpen",
      flexion: 20,
      abduction: 0,
      twist: 0,
      rotation: OPEN,
      residual: [0, 0, 0],
      incisorShift: [-0.01, -0.03, 0],
    },
    {
      channel: "jawLeft",
      flexion: 0,
      abduction: 6,
      twist: 0,
      rotation: SIDE,
      residual: [0.004, -0.001, -0.002],
      incisorShift: [0.004, 0, -0.008],
    },
  ],
};

/** How far the centre of the lower lip at `(x, y)` falls as `JAW` opens, metres. */
function lipFall(x: number, y: number): number {
  const [retreat, fall]: readonly number[] = JAW.channels[0]!.incisorShift;
  return about(OPEN, [0, 0, 0], [x, y, 0])[1]! - y + HUMAN_LIP_OPENING.edge[1] * AutoMovieGeometryMath.hypot(retreat!, fall!);
}

/** Three vertices about the chin, rest metres, and their jaw weights. */
const POSITIONS: number[] = [0.09, 1.47, 0.01, 0.1, 1.5, -0.02, 0.08, 1.46, 0];
const WEIGHTS: Float64Array = Float64Array.of(1, 0.5, 0);

describe("the jaw share across the oral patch", (): void => {
  test("opening and closing use the same material neighbours", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace(1);
    const x: number = mouth.vestibule.x / 1000;
    const y: number = mouth.stomion / 1000;
    const h: number = HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
    function transfer(reverse: boolean): Float64Array {
      const positions: number[] = [];
      const moves: number[] = [];
      for (const side of [-1, 1])
        for (const [u, v] of [[0, -h], [0, h], [h, 0]] as const) {
          positions.push(x + u, y + side * (reverse ? h : 0), v);
          moves.push(0, (reverse ? -side : side) * h, 0);
        }
      const opening: Float64Array = Float64Array.from(moves);
      const fit: ReturnType<typeof prepareHumanOralTransfer> = prepareHumanOralTransfer({
        positions, indices: [0, 1, 2, 3, 5, 4], mouth, opening, pivot: [x, y, 0],
        jawWeights: new Float64Array(6), lining: new Uint8Array(6), attached: new Uint8Array(6),
      });
      assert.ok(fit);
      fit.apply(opening, (p: readonly number[], out: number[]): void => {
        for (let a: number = 0; a < 3; ++a) out[a] = p[a]!;
      });
      return opening;
    }
    const forward: Float64Array = transfer(false);
    const backward: Float64Array = transfer(true);
    for (let k: number = 0; k < forward.length; ++k)
      assert.ok(Math.abs(forward[k]! + backward[k]!) < 1e-12);
  });

  test("keeps the dominant joint first when merging a split influence", (): void => {
    const bones: number[] = [2, 0, 0, 1];
    const weights: number[] = [0.375, 0.25, 0.25, 0.125];
    const bind: (vertex: number, share: number) => number =
      prepareHumanJawRedistribution(0, 1, bones, weights);
    near([bind(0, 0.125)], [0.125], Number.EPSILON);
    assert.deepEqual(bones, [0, 2, 1, 0]);
    near(weights, [0.5, 0.375, 0.125, 0], Number.EPSILON);
  });

  test("includes the primary joint's normalization remainder", (): void => {
    const bones: number[] = [1, 0, 1, 1];
    const weights: number[] = [0.75, 0.25 - Number.EPSILON, 0, Number.EPSILON];
    const bind: (vertex: number, share: number) => number =
      prepareHumanJawRedistribution(0, 1, bones, weights);
    near([bind(0, 0.5)], [0.5], Number.EPSILON / 2);
    near(weights, [0.5, 0.5, 0, 0], Number.EPSILON / 2);
  });

  test("keeps other bones, and the lightest of a full row gives its slot to the head", (): void => {
    const bones: number[] = [0, 2, 0, 0, 1, 2, 3, 4, 0, 1, 2, 3];
    const weights: number[] = [0.75, 0.25, 0, 0, 0.5, 0.25, 0.125, 0.125, 0.5, 0.25, 0.125, 0.125];
    const bind: (vertex: number, share: number) => number =
      prepareHumanJawRedistribution(0, 1, bones, weights);
    near([bind(0, 0.5), bind(1, 0.25), bind(2, 1)], [0.5, 0.25, 0.75], Number.EPSILON);
    assert.deepEqual(bones, [1, 2, 0, 0, 0, 2, 1, 3, 1, 2, 3, 0]);
    near(weights, [0.5, 0.25, 0.25, 0, 0.375, 0.25, 0.25, 0.125, 0.75, 0.125, 0.125, 0], Number.EPSILON);
  });
});

/** The jaw's turn about the pivot, then `slide`, applied to `p`. */
const about = (
  q: AutoMovieQuaternionTuple,
  slide: readonly number[],
  p: readonly number[],
): number[] => {
  const turned: number[] = apply(
    matrix(q),
    [0, 1, 2].map((a: number): number => p[a]! - PIVOT[a]!),
  );
  return [0, 1, 2].map(
    (a: number): number => turned[a]! + PIVOT[a]! + slide[a]!,
  );
};

describe("prepareHumanJawTargets", (): void => {
  test("the skin spanning a raised lining stays outside it under a shape of the face", (): void => {
    for (const scale of [0.9, 1.1]) {
      const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace(scale);
      const x: number = mouth.vestibule.x / 1000;
      const y: number = (mouth.stomion - 3 * mouth.lower) / 1000;
      const r: number = HUMAN_MOUTH_PRIOR_MUCOSA / 2000;
      const positions: number[] = [x, y, 0];
      for (const offset of [-r, r / 4])
        for (let i: number = 0; i < 3; ++i) {
          const angle: number = 2 * Math.PI * i / 3;
          positions.push(x + offset, y + r * AutoMovieGeometryMath.cos(angle), r * AutoMovieGeometryMath.sin(angle));
        }
      const opening: IHumanJawRig.IMotion = {
        ...JAW.channels[0]!, rotation: [0, 0, 0, 1], incisorShift: [0, 0, 0],
      };
      const donor: IAutoMovieMeshMorphTarget = {
        name: "mouthLowerDownLeft", indices: [4, 5, 6],
        positions: [-r, 0, 0, -r, 0, 0, -r, 0, 0], normals: null,
      };
      let callbacks: number | undefined;
      const { face }: ReturnType<typeof prepareHumanJawTargets> = prepareHumanJawTargets({
        accuracy: HUMAN_SKIN_ACCURACY,
        jaw: { ...JAW, channels: [opening] },
        mouth, positions,
        indices: [0, 2, 1, 0, 3, 2, 0, 1, 3, 4, 5, 6],
        jawWeights: new Float64Array(7).fill(1),
        face: [donor], lining: [0, 1, 2, 3], shape,
        onSubStage: ({ subStage, counts }): void => {
          if (subStage === "jawArticulation") callbacks = counts?.placementCallbacks;
        },
      });
      assert.equal(callbacks, 1);
      const target: IAutoMovieMeshMorphTarget = face[0]!;
      const mean: number = [4, 5, 6].reduce(
        (sum: number, v: number): number => sum + shiftOf(target, v)[0]!, 0,
      ) / 3;
      near(shiftOf(target, 0), [0, 0, 0], 1e-12);
      assert.ok(mean < 0 && mean > -r / 4, `skin clearance ${1000 * (r / 4 + mean)} mm`);
    }
  });

  test("direct targets retain their support outside the oral field", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const x: number = mouth.front / 1000;
    const y: number = mouth.stomion / 1000;
    const r: number = HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
    const forehead: IAutoMovieMeshMorphTarget = {
      name: "browInnerUp", indices: [4], positions: [0, r, 0], normals: [0, 0, 0],
    };
    const mixed: IAutoMovieMeshMorphTarget = {
      name: "cheekPuff", indices: [0, 4], positions: [r, 0, 0, 0, 0, -r], normals: null,
    };
    const { face }: ReturnType<typeof prepareHumanJawTargets> = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: { ...JAW, channels: [JAW.channels[0]!] },
      mouth,
      positions: [
        x, y, 0, x, y, r, x, y + r, 0, x - r, y, 0,
        x, (mouth.subnasale + mouth.width) / 1000, 0,
      ],
      indices: [0, 1, 2, 1, 3, 2],
      jawWeights: new Float64Array(5),
      face: [mixed, forehead],
      lining: [3], shape,
    });
    assert.equal(face.length, 2);
    assert.equal(face[0]!.name, mixed.name);
    near(shiftOf(face[0]!, 4), [0, 0, -r], 1e-12);
    assert.equal(face[1], forehead);
  });

  test("the two lip arcs retain their separation halfway to each corner", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const front: number = mouth.front / 1000;
    const height: number = mouth.stomion / 1000;
    const width: number = mouth.width / 1000;
    const positions: number[] = [0, 0, -1, 1, -0.5, -0.5, 0.5, 0.5].flatMap(
      (z: number): number[] => [front, height, z * width],
    );
    const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW, positions,
      jawWeights: Float64Array.of(0, 1, 0, 0, 0, 1, 0, 1),
      mouth, lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1, 1, -1, 1, -1),
      lipContact: (): number => mouth.stomion, shape,
    }).articulation[0]!;
    const expectedGap: number =
      -(1 / 2 + HUMAN_LIP_OPENING.slope / 8) * lipFall(front, height);
    const gaps: number[] = [4, 6].map((v: number): number => {
      const upper: number = height + shiftOf(target, v)[1]!;
      const opposite: number = v + 1;
      const start: number = 3 * opposite;
      const lower: number[] = shiftOf(target, opposite).map(
        (d: number, a: number): number => d + positions[start + a]!,
      );
      return upper - about(OPEN, [0, 0, 0], lower)[1]!;
    });
    assert.ok(gaps.every((gap: number): boolean => Math.abs(gap - expectedGap) < 1e-10),
      `halfway gaps ${gaps.join(", ")} m, expected ${expectedGap} m`);
  });

  test("a fixed lip stays where it is under a lateral shift", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const x: number = mouth.front / 1000;
    const y: number = mouth.stomion / 1000;
    const side: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW, mouth,
      positions: [x, y, 0, x, y, 0],
      jawWeights: Float64Array.of(0, 1),
      lining: [],
      rimSides: Int8Array.of(1, -1), lipContact: (): number => mouth.stomion,
      shape,
    }).articulation[1]!;
    near(shiftOf(side, 0), [0, 0, 0], 1e-10);
  });

  test("skin immediately below the fitted slit travels with the lower rim", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const contact: number = mouth.contact[0]! + 0.25;
    const positions: number[] = [
      mouth.front, contact - 0.02, 0,
      mouth.front + 0.16, contact - 0.14, 0,
      mouth.front, contact + 0.02, 0,
    ].map((x: number): number => x / 1000);
    const rimSides: Int8Array = Int8Array.of(-1, 0, 1);
    const input: Parameters<typeof prepareHumanJawTargets>[0] = {
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions,
      jawWeights: Float64Array.of(1, 1, 0),
      mouth,
      lipContact: prepareHumanLipContact(positions, rimSides, mouth),
      lining: [],
      rimSides,
      shape,
    };
    const open: IAutoMovieMeshMorphTarget = prepareHumanJawTargets(input).articulation[0]!;
    const edge: number[] = [0, 1, 2].map((k: number): number =>
      positions[3 + k]! + shiftOf(open, 1)[k]! - positions[k]! - shiftOf(open, 0)[k]!,
    );
    const length: number = 1000 * AutoMovieGeometryMath.hypot(edge[0]!, edge[1]!, edge[2]!);
    assert.ok(length < HUMAN_MOUTH_PRIOR_MUCOSA, `lower lip edge stretched to ${length} mm`);
  });

  /**
   * The lower free edge tracks its own incisors when the mouth opens.
   */
  test("the lower rim sinks past the mandible by its share without folding through the vestibule", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const rest: number[] = [mouth.front / 1000, mouth.stomion / 1000, 0];
    const input: Parameters<typeof prepareHumanJawTargets>[0] = {
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: rest,
      jawWeights: Float64Array.of(1),
      mouth,
      lining: [],
      rimSides: Int8Array.of(-1),
      lipContact: (): number => mouth.stomion,
      shape,
    };
    const open: IAutoMovieMeshMorphTarget = prepareHumanJawTargets(input).articulation[0]!;
    const delta: number[] = shiftOf(open, 0);
    const point: number[] = rest.map((p: number, k: number): number => p + delta[k]!);
    const posed: number[] = about(OPEN, [0, 0, 0], point);
    const travel: number = posed[1]! - rest[1]!;
    const miss: number = 1000 * Math.abs(travel - lipFall(rest[0]!, rest[1]!));
    assert.ok(miss < 1e-6, `lower lip drifted ${miss} mm from its path`);
  });

  test("each jaw weight shares an identical turn and prepares no inverse for a slide", (): void => {
    const input: Parameters<typeof prepareHumanJawTargets>[0] = {
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      lining: [],
      shape,
    };
    const expected: ReturnType<typeof prepareHumanJawTargets> = prepareHumanJawTargets(input);
    let recorded: boolean = false;
    const result: ReturnType<typeof prepareHumanJawTargets> = prepareHumanJawTargets({
      ...input,
      onSubStage: ({ subStage, counts }): void => {
        if (subStage !== "jawArticulation") return;
        recorded = true;
        // The two positive weights take two turns but only one separate slide.
        assert.equal(counts?.blendedFrames, 6);
        assert.equal(counts?.inverseTurns, 4);
        // No oral field requests a callback. Only the sliding channel
        // leaves a nonzero corrective at either of the moving vertices.
        assert.equal(counts?.placementCallbacks, 0);
        assert.equal(counts?.correctiveSolves, 2);
      },
    });
    assert.ok(recorded);
    assert.deepEqual(result, expected);
  });

  test("a fully jaw-weighted vertex reaches the channel's turn and slide under the joint's turn", (): void => {
    const left = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      lining: [],
      shape,
    }).articulation.find((t) => t.name === "jawLeft");
    const rest: number[] = POSITIONS.slice(0, 3);
    const d: number[] = shiftOf(left!, 0);
    const skinned: number[] = about(SIDE, [0, 0, 0], [
      rest[0]! + d[0]!,
      rest[1]! + d[1]!,
      rest[2]! + d[2]!,
    ]);
    const wanted: number[] = about(SIDE, JAW.channels[1]!.residual, rest);
    for (let a: number = 0; a < 3; ++a)
      assert.ok(Math.abs(skinned[a]! - wanted[a]!) < 1e-12, `axis ${a}`);
  });

  test("the target's normals come from the surface posed by the channel, carried back by the joint's inverse turn", (): void => {
    // The pose reads the shifts, which the caller clears after the call.
    const normal: number[] = [0.48, 0.6, 0.64];
    const read: number[][][] = [];
    prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      lining: [],
      shape: (shift, moved, pose) => {
        const posed: number[] = [0, 0, 0];
        const unweighted: number[] = [0, 0, 0];
        const back: number[] = [0, 0, 0];
        pose!.at(0, posed);
        pose!.at(2, unweighted);
        pose!.back(0, apply(matrix(SIDE), normal), back);
        read.push([posed, unweighted, back]);
        return shape(shift, moved);
      },
    });
    // The opening has no residual and moves nothing; jawLeft does.
    assert.equal(read.length, 1);
    const [posed, unweighted, back] = read[0]!;
    const wanted: number[] = about(SIDE, JAW.channels[1]!.residual, POSITIONS.slice(0, 3));
    for (let a: number = 0; a < 3; ++a) {
      assert.ok(Math.abs(posed![a]! - wanted[a]!) < 1e-12, `position axis ${a}`);
      assert.ok(Math.abs(back![a]! - normal[a]!) < 1e-12, `normal axis ${a}`);
    }
    // Without jaw weight, the posed surface is the rest one.
    near(unweighted, POSITIONS.slice(6, 9), 1e-12);
  });

  test("a vertex without jaw weight stays where it is", (): void => {
    const left = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      lining: [],
      shape,
    }).articulation.find((t) => t.name === "jawLeft");
    near(shiftOf(left!, 2), [0, 0, 0], 5e-13);
  });

  test("a vertex at half weight reaches the blend of the channel's motion", (): void => {
    const left = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      lining: [],
      shape,
    }).articulation.find((t) => t.name === "jawLeft");
    const rest: number[] = POSITIONS.slice(3, 6);
    const d: number[] = shiftOf(left!, 1);
    // Half of the turn about the jaw's line is the turn by half its angle.
    const skinned: number[] = about(turn([0.6, 0.8, 0], 3), [0, 0, 0],
      [0, 1, 2].map((a: number): number => rest[a]! + d[a]!));
    const [x, y, z]: readonly number[] = about(SIDE, JAW.channels[1]!.residual, [0, 0, 0]);
    const wanted = AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.blend(
      [
        { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        { position: { x: x!, y: y!, z: z! }, rotation: { x: SIDE[0], y: SIDE[1], z: SIDE[2], w: SIDE[3] } },
      ],
      [0.5, 0.5],
    ))({ x: rest[0]!, y: rest[1]!, z: rest[2]! });
    near(skinned, [wanted.x, wanted.y, wanted.z], 1e-12);
  });

  test("the opening's target is a corrective driven by the jaw's flexion through the flexion limit", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const [open] = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions: [mouth.front / 1000, mouth.stomion / 1000, 0, 0.09, 1.47, 0.01],
      jawWeights: Float64Array.of(1, 1),
      mouth,
      lining: [],
      rimSides: Int8Array.of(-1, 0),
      lipContact: (): number => mouth.stomion,
      shape,
    }).articulation;
    assert.equal(open!.name, "jaw_open_corrective");
    const [factor, ...others] = open!.weight!.factors;
    assert.deepEqual(others, []);
    assert.deepEqual(factor!.coordinate, { of: "jaw", axis: "flexion" });
    assert.equal(factor!.curve.points.length, 3);
    for (const [i, degrees] of [0, 20, 32].entries()) {
      const { source, output }: IAutoMovieDrivenCurvePoint = factor!.curve.points[i]!;
      near([source, output], [degrees, degrees / 20], 1e-12);
    }
  });

  test("skin and lining bound to the jaw ride its turn and leave the opening nothing to correct", (): void => {
    for (const lining of [[0], []])
      assert.deepEqual(
        prepareHumanJawTargets({
          accuracy: HUMAN_SKIN_ACCURACY, jaw: JAW, positions: POSITIONS, jawWeights: WEIGHTS, lining, shape,
        })
          .articulation.map((target): string => target.name),
        ["jawLeft"],
      );
  });

  test("at jawOpen 1, the central lip gap is the lower lip's vertical travel",(): void => {
    const { mouth } = createHumanSkinTubeFace();
    const front: number = mouth.front / 1000;
    const height: number = mouth.stomion / 1000;
    const width: number = mouth.width / 1000;
    const positions: number[] = [
      front, height, 0,
      front, height, 0,
      front, height, -width,
      front, height, width,
    ];
    const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions,
      jawWeights: Float64Array.of(0, 1, 0, 0),
      mouth,
      lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1),
      lipContact: (): number => mouth.stomion,
      shape,
    }).articulation[0]!;
    const upperY: number = height + shiftOf(target, 0)[1]!;
    const lowerMoved: number[] = [0, 1, 2].map(
      (k: number): number => positions[3 + k]! + shiftOf(target, 1)[k]!,
    );
    const lowerY: number = about(OPEN, [0, 0, 0], lowerMoved)[1]!;
    const lipGapMm: number = (upperY - lowerY) * 1000;
    const expectedGapMm: number = -lipFall(front, height) * 1000;
    assert.ok(
      Math.abs(lipGapMm - expectedGapMm) < 1e-6,
      `lip gap ${lipGapMm.toFixed(3)} mm differs from expected ${expectedGapMm.toFixed(3)} mm`,
    );
  });

  test("chin skin below the lower vermilion border turns with the mandible without clamping at -mouth.lower", (): void => {
    const { mouth } = createHumanSkinTubeFace();
    const front: number = mouth.front / 1000;
    const height: number = mouth.stomion / 1000;
    const width: number = mouth.width / 1000;
    // Midline chin vertex 22 mm below stomion (past mouth.lower = 10 mm, above menton).
    const chinOffsetMm: number = -(mouth.lower + 12);
    const chinY: number = (mouth.stomion + chinOffsetMm) / 1000;
    const positions: number[] = [
      front, height, 0,
      front, height, 0,
      front, height, -width,
      front, height, width,
      // Protrude the chin 8 mm ahead of the incisor to verify exact rigid 2D
      // rotation about `jaw.pivot` on both X and Y (no omitted -(x - x_inc)*sin).
      front + 0.008, chinY, 0,
    ];
    const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions,
      jawWeights: Float64Array.of(0, 1, 0, 0, 1),
      mouth,
      lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1, 0),
      lipContact: (): number => mouth.stomion,
      shape,
    }).articulation[0]!;
    const chinMoved: number[] = [0, 1, 2].map(
      (k: number): number => positions[12 + k]! + shiftOf(target, 4)[k]!,
    );
    const chinPosed: number[] = about(OPEN, [0, 0, 0], chinMoved);
    const chinRigid: number[] = about(OPEN, [0, 0, 0], positions.slice(12, 15));
    // The chin makes the exact turn about `jaw.pivot` in both X and Y regardless of
    // its protrusion. What it sinks past the turn is the border's share, whose
    // influence fades out by the menton.
    const [retreat, fall]: readonly number[] = JAW.channels[0]!.incisorShift;
    const extent: number = 12 / (mouth.stomion - mouth.menton[1] - mouth.lower);
    const sink: number =
      1000 *
      AutoMovieGeometryMath.hypot(retreat!, fall!) *
      (1 - AutoMovieGeometryUnitStepOperations.smoothstep(extent));
    const [forward, up] = HUMAN_LIP_OPENING.border;
    const bulgeMm: number = (chinPosed[0]! - chinRigid[0]!) * 1000;
    const liftMm: number = (chinPosed[1]! - chinRigid[1]!) * 1000;
    assert.ok(
      Math.abs(bulgeMm - forward * sink) < 1e-6 && Math.abs(liftMm - up * sink) < 1e-6,
      `chin offset (${bulgeMm.toFixed(6)}, ${liftMm.toFixed(6)}) mm relative to rigid mandible`,
    );
  });

  test("an open lip rim medial of the commissure follows the unpinched cubic arc at its mesh ring step", (): void => {
    const { mouth } = createHumanSkinTubeFace();
    const front: number = mouth.front / 1000;
    const height: number = mouth.stomion / 1000;
    const width: number = mouth.width / 1000;
    // Include an inner rim pair 0.4 mm medial of the right commissure (modeling
    // a real port mesh ring step < HUMAN_MOUTH_PRIOR_MUCOSA = 2 mm) and a test
    // pair 1.0 mm medial of the right commissure.
    const zNear: number = width - 0.0004;
    const zTest: number = width - 0.001;
    const positions: number[] = [
      front, height, 0,
      front, height, 0,
      front, height, -width,
      front, height, width,
      front, height, zNear,
      front, height, zNear,
      front, height, zTest,
      front, height, zTest,
    ];
    const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      jaw: JAW,
      positions,
      jawWeights: Float64Array.of(0, 1, 0, 0, 0, 1, 0, 1),
      mouth,
      lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1, 1, -1, 1, -1),
      lipContact: (): number => mouth.stomion,
      shape,
    }).articulation[0]!;
    const upperY: number = height + shiftOf(target, 6)[1]!;
    const lowerMoved: number[] = [0, 1, 2].map(
      (k: number): number => positions[21 + k]! + shiftOf(target, 7)[k]!,
    );
    const lowerY: number = about(OPEN, [0, 0, 0], lowerMoved)[1]!;
    const gapMm: number = (upperY - lowerY) * 1000;
    const s: number = zTest / width;
    const corner: number =
      AutoMovieGeometryUnitStepOperations.smoothstep(s) +
      HUMAN_LIP_OPENING.slope * (s * s * s - s * s);
    const expectedGapMm: number = -(1 - corner) * lipFall(front, height) * 1000;
    assert.ok(
      Math.abs(gapMm - expectedGapMm) < 0.05,
      `open lip gap 1 mm medial of commissure is ${gapMm.toFixed(3)} mm, expected ${expectedGapMm.toFixed(3)} mm`,
    );
  });

  test("a facial shape away from the mouth passes the jaw unchanged", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> =
      createHumanSkinTubeFace();
    // Vertices 0..3 form a small lip patch; vertices 4..6 sit on the distant forehead.
    const positions: number[] = [
      mouth.front / 1000, mouth.stomion / 1000, 0,
      mouth.front / 1000, (mouth.stomion - 2) / 1000, 0,
      mouth.front / 1000, mouth.stomion / 1000, 0.01,
      (mouth.front - 2) / 1000, mouth.stomion / 1000, 0,
      0, (mouth.subnasale + 120) / 1000, 0,
      0.01, (mouth.subnasale + 120) / 1000, 0,
      0, (mouth.subnasale + 130) / 1000, 0.01,
    ];
    const indices: number[] = [0, 1, 2, 0, 2, 3, 4, 5, 6];
    const unrelatedWithNormals: IAutoMovieMeshMorphTarget = {
      name: "browInnerUp",
      indices: [4, 5],
      positions: [0, 0.002, 0, 0, 0.002, 0],
      normals: [0, 0, 0, 0, 0, 0],
    };
    const unrelatedNoNormals: IAutoMovieMeshMorphTarget = {
      name: "browOuterUpLeft",
      indices: [4],
      positions: [0, 0.001, 0],
      normals: null,
    };

    for (const liningField of [undefined, null] as const) {
      const { face }: ReturnType<typeof prepareHumanJawTargets> = prepareHumanJawTargets({
        accuracy: HUMAN_SKIN_ACCURACY,
        jaw: { ...JAW, channels: [JAW.channels[0]!] },
        positions,
        indices,
        mouth,
        jawWeights: Float64Array.of(0, 1, 0, 1, 0, 0, 0),
        lining: [3],
        liningField,
        shape,
        face: [unrelatedWithNormals, unrelatedNoNormals],
      });
      assert.equal(face[0], unrelatedWithNormals);
      positions.forEach((_, i): void => {
        if (i % 3 !== 0) return;
        const moved: readonly number[] = shiftOf(face[1]!, i / 3);
        [0, i / 3 === 4 ? 0.001 : 0, 0].forEach((expected, axis): void =>
          assert.ok(Math.abs(moved[axis]! - expected) <= 1e-10, `vertex ${i / 3} on axis ${axis}`));
      });
    }
  });
});
