import assert from "node:assert/strict";
import { AutoMovieCoreSkinning } from "@automovie/core";
import { describe, test } from "vitest";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieHumanToothPlacement,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanFaceUnitsFollowers } from "../face-units/IHumanFaceUnitsFollowers";
import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargetInput } from "./IHumanJawTargetInput";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { HUMAN_MOUTH_CLOSED } from "../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { humanToothLabialProfile } from "../head/mouth-construction/humanToothLabialProfile";
import { quantizeSkinWeightRowU16 } from "./archive/quantizeSkinWeightRowU16";
import { fillHumanMouthLining } from "./fillHumanMouthLining";
import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";

const NO_FOLLOWERS: IHumanFaceUnitsFollowers = {
  vertices: new Int32Array(0),
  starts: Int32Array.of(0),
  leaders: new Int32Array(0),
  weights: new Float64Array(0),
};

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
  return [
    axis[0] * Math.sin(half),
    axis[1] * Math.sin(half),
    axis[2] * Math.sin(half),
    Math.cos(half),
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
const JAW: IHumanJawRig = {
  pivot: PIVOT,
  incisor: [0.1, 1.49, 0],
  facialJaw: [0.02, 1.5, 0],
  headTurn: 0,
  reach: 0.095,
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

  test("preserves other bone weights and returns only a storable share", (): void => {
    const bones: number[] = [0, 2, 0, 0, 1, 2, 3, 4, 0, 1, 2, 3];
    const weights: number[] = [0.75, 0.25, 0, 0, 0.5, 0.25, 0.125, 0.125, 0.5, 0.25, 0.125, 0.125];
    const bind: (vertex: number, share: number) => number =
      prepareHumanJawRedistribution(0, 1, bones, weights);
    near([bind(0, 0.5), bind(1, 0.25), bind(2, 1)], [0.5, 0.5, 0.75], Number.EPSILON);
    assert.deepEqual(bones, [1, 2, 0, 0, 1, 2, 3, 4, 1, 2, 3, 0]);
    near(weights, [0.5, 0.25, 0.25, 0, 0.5, 0.25, 0.125, 0.125, 0.75, 0.125, 0.125, 0], Number.EPSILON);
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
  test.each([
    ["viseme_FF", 0, 0],
    ["jawForward", 1, 0],
    ["jawLeft", 0, -1],
    ["jawRight", 0, 1],
    ["mouthLowerDownLeft", 0, 0],
  ] as const)("the skin spanning a raised lining stays outside it under %s", (
    channel: string, dx: number, dz: number,
  ): void => {
    for (const scale of [0.9, 1.1]) {
      const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace(scale);
      const x: number = mouth.vestibule.x / 1000;
      const y: number = (mouth.stomion - 3 * mouth.lower) / 1000;
      const r: number = HUMAN_MOUTH_PRIOR_MUCOSA / 2000;
      const positions: number[] = [x, y, 0];
      for (const offset of [-r, r / 4])
        for (let i: number = 0; i < 3; ++i) {
          const angle: number = 2 * Math.PI * i / 3;
          positions.push(x + offset, y + r * Math.cos(angle), r * Math.sin(angle));
        }
      const opening: IHumanJawRig.IMotion = {
        ...JAW.channels[0]!, rotation: [0, 0, 0, 1], incisorShift: [0, 0, 0],
      };
      const slide: AutoMovieVector3Tuple = [dx * r, 0, dz * r];
      const load: IHumanJawRig.IMotion = {
        ...opening, channel, flexion: 0, residual: slide, incisorShift: slide,
      };
      const direct: boolean = channel === "mouthLowerDownLeft";
      const donor: IAutoMovieMeshMorphTarget = {
        name: channel, indices: [4, 5, 6],
        positions: [-r, 0, 0, -r, 0, 0, -r, 0, 0], normals: null,
      };
      const { face, articulation }: ReturnType<typeof prepareHumanJawTargets> = prepareHumanJawTargets({
        jaw: { ...JAW, channels: direct ? [opening] : [opening, load] },
        method: "dual-quaternion", mouth, positions,
        indices: [0, 2, 1, 0, 3, 2, 0, 1, 3, 4, 5, 6],
        jawWeights: new Float64Array(7).fill(1),
        carried: [donor], face: direct ? [donor] : [],
        motions: new Map(), lining: [0, 1, 2, 3], followers: NO_FOLLOWERS, shape,
      });
      const targets: IAutoMovieMeshMorphTarget[] = direct ? face : articulation;
      const target: IAutoMovieMeshMorphTarget = targets.find(
        (t: IAutoMovieMeshMorphTarget): boolean => t.name === channel,
      )!;
      const mean: number = [4, 5, 6].reduce(
        (sum: number, v: number): number => sum + shiftOf(target, v)[0]!, 0,
      ) / 3 - slide[0];
      near(shiftOf(target, 0), slide, 1e-12);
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
      jaw: { ...JAW, channels: [JAW.channels[0]!] },
      method: "linear", mouth,
      positions: [
        x, y, 0, x, y, r, x, y + r, 0, x - r, y, 0,
        x, (mouth.subnasale + mouth.width) / 1000, 0,
      ],
      indices: [0, 1, 2, 1, 3, 2],
      jawWeights: new Float64Array(5),
      carried: [mixed, forehead], face: [mixed, forehead], motions: new Map(),
      lining: [3], followers: NO_FOLLOWERS, shape,
    });
    assert.equal(face.length, 2);
    assert.equal(face[0]!.name, mixed.name);
    near(shiftOf(face[0]!, 4), [0, 0, -r], 1e-12);
    assert.equal(face[1], forehead);
  });

  test("a stationary upper rim clears the preceding channel on every lining copy", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const positions: number[] = [
      100, 1509, 0, 100, 1507, 0, 90, 1508, -25, 90, 1508, 25,
      99, 1509, 0, 99, 1509, 0,
    ].map((value: number): number => value / 1000);
    const liningField: ReturnType<typeof fillHumanMouthLining> = fillHumanMouthLining({
      positions, mouth,
      indices: [0, 2, 4, 0, 5, 3],
      coordinates: [0, 1, 0, 0, -1, 0, 0, 0, -1, 0, 0, 1, 1, 1, 0, 1, 1, 0],
      owners: ["trunk", "band.mouth"],
      coincident: Int32Array.of(0, 1, 2, 3, 4, 4),
      crease: new Map([[4, 0]]),
      boneIndices: new Array<number>(24).fill(0),
      weights: Array.from({ length: 24 }, (_: unknown, i: number): number => Number(i % 4 === 0)),
    });
    const names: string[] = ["viseme_aa", "viseme_E"];
    const channels: IHumanJawRig.IMotion[] = names.map((channel: string): IHumanJawRig.IMotion => ({
      ...JAW.channels[0]!, channel, flexion: 0, rotation: [0, 0, 0, 1], incisorShift: [0, 0, 0],
    }));
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanJawTargets({
      jaw: { ...JAW, channels }, method: "linear", positions, mouth,
      jawWeights: new Float64Array(6),
      carried: names.map((name: string, i: number): IAutoMovieMeshMorphTarget => ({
        name, indices: [i], positions: [0, i === 0 ? 0.001 : -0.001, 0], normals: null,
      })),
      motions: new Map(), lining: [4, 5], liningField,
      rimSides: Int8Array.of(1, -1, 1, 1, 0, 0),
      lipContact: (): number => mouth.stomion,
      followers: NO_FOLLOWERS, shape,
    }).articulation;
    for (const v of [0, 4, 5]) {
      assert.ok(Math.abs(shiftOf(targets[0]!, v)[1]! - 0.001) < 1e-12);
      near(shiftOf(targets[1]!, v), [0, 0, 0], 1e-12);
    }
  });

  test("opening follows MetaHuman's measured lip-follow shares at every landmark", (): void => {
    const [retreat, fall]: AutoMovieVector3Tuple = JAW.channels[0]!.incisorShift;
    const chord: number = Math.hypot(retreat, fall);
    for (const scale of [0.9, 1.1]) {
      const { mouth } = createHumanSkinTubeFace();
      const width: number = mouth.width * scale;
      const positions: number[] = [0, 0, -width, -width, width, width].flatMap(
        (z: number): number[] => [mouth.front / 1000, mouth.stomion / 1000, z / 1000],
      );
      const corner: number[] = [0.521 * retreat, 0.386 * fall, 0.054 * chord];
      const opposite: number[] = [corner[0]!, corner[1]!, -corner[2]!];
      const expectedShifts: number[][] = [
        [0, 0.045 * fall, 0], [0.927 * retreat, 0.947 * fall, 0],
        corner, corner, opposite, opposite,
      ];
      const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
        jaw: JAW,
        method: "linear",
        positions,
        jawWeights: Float64Array.of(0, 1, 0, 1, 0, 1),
        carried: [{
          name: "jawOpen", indices: [0, 1, 2, 3, 4, 5],
          positions: expectedShifts.flat(), normals: null,
        }],
        motions: new Map(),
        mouth: { ...mouth, width },
        lining: [],
        rimSides: Int8Array.of(1, -1, 1, -1, 1, -1),
        lipContact: (): number => mouth.stomion,
        followers: NO_FOLLOWERS,
        shape,
      }).articulation[0]!;
      expectedShifts.forEach((expected: number[], v: number): void => {
        const rest: number[] = positions.slice(3 * v, 3 * v + 3);
        const moved: number[] = shiftOf(target, v).map((d, k) => d + rest[k]!);
        const posed: number[] = v % 2 === 0 ? moved : about(OPEN, [0, 0, 0], moved);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(posed[k]! - rest[k]! - expected[k]!) < 1e-10,
            `landmark ${v}, axis ${k}: ${posed[k]! - rest[k]!} vs ${expected[k]}`);
      });
    }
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
      jaw: JAW, method: "linear", positions,
      jawWeights: Float64Array.of(0, 1, 0, 0, 0, 1, 0, 1),
      carried: [{
        name: "jawOpen", indices: [4], positions: [0.001, 0, 0], normals: null,
      }],
      motions: new Map(), mouth, lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1, 1, -1, 1, -1),
      lipContact: (): number => mouth.stomion, followers: NO_FOLLOWERS, shape,
    }).articulation[0]!;
    const expectedGap: number =
      -Math.sqrt(0.75) * (0.947 - 0.045) * JAW.channels[0]!.incisorShift[1];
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

  test("a lateral shift visits a fixed lip only for its own carried target", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const x: number = mouth.front / 1000;
    const y: number = mouth.stomion / 1000;
    let reads: number = 0;
    const input: Parameters<typeof prepareHumanJawTargets>[0] = {
      jaw: JAW, method: "linear", mouth,
      positions: {
        length: 6,
        get 0(): number {
          ++reads;
          return x;
        },
        1: y, 2: 0, 3: x, 4: y, 5: 0,
      },
      jawWeights: Float64Array.of(0, 1),
      carried: [], motions: new Map(), lining: [],
      rimSides: Int8Array.of(1, -1), lipContact: (): number => mouth.stomion,
      followers: NO_FOLLOWERS, shape,
    };
    prepareHumanJawTargets({ ...input, jaw: { ...JAW, channels: [JAW.channels[0]!] } });
    const opening: number = reads;
    reads = 0;
    prepareHumanJawTargets(input);
    assert.equal(reads, opening);
    const side: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
      ...input,
      carried: [{ name: "jawLeft", indices: [0], positions: [0, 0, 0.001], normals: null }],
    }).articulation[1]!;
    assert.ok(Math.abs(shiftOf(side, 0)[2]! - 0.001) < 1e-10);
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
      jaw: JAW,
      method: "dual-quaternion",
      positions,
      jawWeights: Float64Array.of(1, 1, 0),
      carried: [],
      motions: new Map<string, IHumanRigidMotion>(),
      mouth,
      lipContact: prepareHumanLipContact(positions, rimSides, mouth),
      lining: [],
      rimSides,
      followers: NO_FOLLOWERS,
      shape,
    };
    const open: IAutoMovieMeshMorphTarget = prepareHumanJawTargets(input).articulation[0]!;
    const edge: number[] = [0, 1, 2].map((k: number): number =>
      positions[3 + k]! + shiftOf(open, 1)[k]! - positions[k]! - shiftOf(open, 0)[k]!,
    );
    const length: number = 1000 * Math.hypot(...edge);
    assert.ok(length < HUMAN_MOUTH_PRIOR_MUCOSA, `lower lip edge stretched to ${length} mm`);
  });

  /**
   * The lower free edge should track its own incisors when the mouth opens.
   * At 20 degrees, adding this donor's extra 10 mm of downward travel
   * used to carry the rim 10.058 mm farther down than the incisor.
   */
  test("the lower rim follows the incisor without folding through the vestibule", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const rest: number[] = [mouth.front / 1000, mouth.stomion / 1000, 0];
    const input: Parameters<typeof prepareHumanJawTargets>[0] = {
      jaw: JAW,
      method: "dual-quaternion",
      positions: rest,
      jawWeights: Float64Array.of(1),
      carried: [{
        name: "jawOpen",
        indices: [0],
        positions: [0, -mouth.lower / 1000, 0],
        normals: null,
      }],
      motions: new Map<string, IHumanRigidMotion>(),
      mouth,
      lining: [],
      rimSides: Int8Array.of(-1),
      lipContact: (): number => mouth.stomion,
      followers: NO_FOLLOWERS,
      shape,
    };
    const open: IAutoMovieMeshMorphTarget = prepareHumanJawTargets(input).articulation[0]!;
    const delta: number[] = shiftOf(open, 0);
    const point: number[] = rest.map((p: number, k: number): number => p + delta[k]!);
    const posed: number[] = about(OPEN, [0, 0, 0], point);
    const travel: number = posed[1]! - rest[1]!;
    const miss: number = 1000 * Math.abs(travel - JAW.channels[0]!.incisorShift[1]);
    assert.ok(miss < HUMAN_MOUTH_PRIOR_MUCOSA, `lower lip drifted ${miss} mm from the incisor`);
  });

  test("the inner lip compresses against the placed upper incisor in speech", (): void => {
    for (const scale of [0.9, 1.1]) {
      const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace(scale);
      const tooth: IAutoMovieHumanToothPlacement = mouth.teeth[0]!;
      assert.equal(tooth.name, "upper.right.centralIncisor");
      const [front, height]: [number, number] = humanToothLabialProfile(tooth).reduce(
        (a: [number, number], b: [number, number]): [number, number] => a[0] > b[0] ? a : b,
      );
      const gap: number = HUMAN_MOUTH_PRIOR_MUCOSA;
      const positions: number[] = [gap, 2 * gap].flatMap((distance: number): number[] =>
        [(front + distance) / 1000, height / 1000, tooth.neck[2] / 1000]);
      const retreat: number = -3 * gap / 1000;
      const motion: IHumanJawRig.IMotion = {
        ...JAW.channels[0]!, channel: "viseme_FF", flexion: 0,
        rotation: [0, 0, 0, 1], incisorShift: [0, 0, 0],
      };
      const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
        jaw: { ...JAW, channels: [motion] }, method: "linear", mouth,
        positions, jawWeights: Float64Array.of(0, 0),
        carried: [{ name: motion.channel, indices: [0, 1], positions: [retreat, 0, 0, retreat, 0, 0], normals: null }],
        motions: new Map(), lining: [], followers: NO_FOLLOWERS, shape,
      }).articulation[0]!;
      const inner: number = positions[0]! + shiftOf(target, 0)[0]!;
      const outer: number = positions[3]! + shiftOf(target, 1)[0]!;
      assert.ok(inner > front / 1000 && inner < outer && outer < positions[3]!,
        `front ${front}, inner ${inner * 1000}, outer ${outer * 1000} mm`);
    }
  });

  test("speech cannot pull the chin through the moving lower lining", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const x: number = mouth.vestibule.x / 1000;
    const y: number = (mouth.vestibule.y - mouth.vestibule.down) / 1000;
    const gap: number = HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
    const positions: number[] = [
      x, y - gap, -gap, x, y - gap, gap, x, y + gap, 0,
      x + gap, y, 0, x + 2 * gap, y, 0,
    ];
    for (const travel of [-gap, gap]) {
      const motion: IHumanJawRig.IMotion = {
        ...JAW.channels[0]!, channel: "viseme_E", flexion: 0,
        rotation: [0, 0, 0, 1], residual: [travel, 0, 0], incisorShift: [travel, 0, 0],
      };
      const target: IAutoMovieMeshMorphTarget = prepareHumanJawTargets({
        jaw: { ...JAW, channels: [motion] }, method: "dual-quaternion", mouth,
        positions, indices: [0, 1, 2], jawWeights: Float64Array.of(1, 1, 1, 1, 1),
        carried: [{ name: motion.channel, indices: [3, 4], positions: [-3 * gap, 0, 0, -3 * gap, 0, 0], normals: null }],
        motions: new Map(), lining: [0, 1, 2], followers: NO_FOLLOWERS, shape,
      }).articulation[0]!;
      const wall: number = x + shiftOf(target, 0)[0]!;
      const inner: number = positions[9]! + shiftOf(target, 3)[0]!;
      const outer: number = positions[12]! + shiftOf(target, 4)[0]!;
      assert.ok(wall < inner && inner < outer && outer < wall + 2 * gap,
        `lining ${wall}, inner ${inner}, outer ${outer}`);
    }
  });

  test("a viseme reaches its carried shift with the jaw corrective active", (): void => {
    const motion: IHumanJawRig.IMotion = {
      ...JAW.channels[0]!,
      channel: "viseme_aa",
      flexion: 10,
      rotation: turn([0, 0, -1], 10),
    };
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanJawTargets({
      jaw: { ...JAW, channels: [motion, ...JAW.channels] },
      method: "dual-quaternion",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [
        { name: "jawOpen", indices: [2], positions: [0, -0.004, 0], normals: null },
        { name: motion.channel, indices: [2], positions: [0, -0.001, 0], normals: null },
      ],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
      shape,
    }).articulation;
    const weights: (number | undefined)[] =
      AutoMovieCoreSkinning.prepareMorphTargetWeights(targets)({
        skeleton: "test",
        root: null,
        joints: [{ bone: "jaw", flexion: 10, abduction: 0, twist: 0 }],
      });
    let shift: number = 0;
    targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
      const weight: number = weights[i] ?? (target.name === motion.channel ? 1 : 0);
      shift += weight * shiftOf(target, 2)[1]!;
    });
    assert.ok(Math.abs(shift + 0.001) < 1e-12, `carried shift was ${shift} m`);
  });

  test("a fully jaw-weighted vertex reaches MetaHuman's motion, turn and slide, under the joint's turn", (): void => {
    const left = prepareHumanJawTargets({
      jaw: JAW,
      method: "dual-quaternion",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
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

  test("the target's normals come from the posed surface, MetaHuman's motion, carried back by the joint's inverse turn", (): void => {
    // The pose reads the shifts, which the caller clears after the call.
    const normal: number[] = [0.48, 0.6, 0.64];
    const read: number[][][] = [];
    prepareHumanJawTargets({
      jaw: JAW,
      method: "dual-quaternion",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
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
    // MetaHuman's opening has no residual and moves nothing; jawLeft does.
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

  test("a vertex without jaw weight keeps the carried target's shift", (): void => {
    const carried: IAutoMovieMeshMorphTarget = {
      name: "jawLeft",
      indices: [2],
      positions: [0.001, -0.002, 0.003],
      normals: null,
    };
    const left = prepareHumanJawTargets({
      jaw: JAW,
      method: "dual-quaternion",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [carried],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
      shape,
    }).articulation.find((t) => t.name === "jawLeft");
    near(shiftOf(left!, 2), [0.001, -0.002, 0.003], 5e-13);
  });

  test("the linear blend at half weight reaches the blend of MetaHuman's motion", (): void => {
    const left = prepareHumanJawTargets({
      jaw: JAW,
      method: "linear",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
      shape,
    }).articulation.find((t) => t.name === "jawLeft");
    const rest: number[] = POSITIONS.slice(3, 6);
    const d: number[] = shiftOf(left!, 1);
    const moved: number[] = [0, 1, 2].map((a: number): number => rest[a]! + d[a]!);
    const joint: number[] = about(SIDE, [0, 0, 0], moved);
    const metaHuman: number[] = about(SIDE, JAW.channels[1]!.residual, rest);
    for (let a: number = 0; a < 3; ++a)
      assert.ok(
        Math.abs(0.5 * moved[a]! + 0.5 * joint[a]! - (0.5 * rest[a]! + 0.5 * metaHuman[a]!)) < 1e-12,
        `axis ${a}`,
      );
  });

  test("the opening's target is a corrective driven by the jaw's flexion through the flexion limit", (): void => {
    const carried: IAutoMovieMeshMorphTarget = {
      name: "jawOpen",
      indices: [2],
      positions: [0, -0.004, 0],
      normals: null,
    };
    const [open] = prepareHumanJawTargets({
      jaw: JAW,
      method: "dual-quaternion",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [carried],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
      shape,
    }).articulation;
    assert.equal(open!.name, "jaw_open_corrective");
    const driver: NonNullable<IAutoMovieMeshMorphTarget["driver"]> = open!.driver!;
    assert.equal(driver.bone, "jaw");
    assert.equal(driver.axis, "flexion");
    assert.equal(driver.factors, undefined);
    assert.equal(driver.curve.points.length, 3);
    for (const [i, degrees] of [0, 20, 32].entries()) {
      const { source, output }: IAutoMovieDrivenCurvePoint = driver.curve.points[i]!;
      near([source, output], [degrees, degrees / 20], 1e-12);
    }
    // The turn about the pivot leaves the opening nothing to slide.
    near(shiftOf(open!, 0), [0, 0, 0], 1e-12);
  });

  test("the lining bound to the jaw rides its turn, while the skin keeps only what MakeHuman's target moves past its own jaw", (): void => {
    // MakeHuman's jaw turns 15 degrees about a point of its own.
    const q: AutoMovieQuaternionTuple = turn([0, 0, -1], 15);
    const centre: number[] = [0, 1.5, 0];
    const turned: number[] = apply(matrix(q), centre);
    const makeHuman: IHumanRigidMotion = {
      rotation: q,
      translation: [
        centre[0]! - turned[0]!,
        centre[1]! - turned[1]!,
        centre[2]! - turned[2]!,
      ],
    };
    const open = (lining: number[]): IAutoMovieMeshMorphTarget =>
      prepareHumanJawTargets({
        jaw: JAW,
        method: "dual-quaternion",
        positions: POSITIONS,
        jawWeights: WEIGHTS,
        carried: [],
        motions: new Map([["jawOpen", makeHuman]]),
        lining,
        followers: NO_FOLLOWERS,
        shape,
      }).articulation.find((t) => t.name === "jaw_open_corrective")!;
    near(shiftOf(open([0]), 0), [0, 0, 0], 1e-12);
    // On the skin, MakeHuman's jaw motion with no carried shift is undone.
    assert.ok(Math.hypot(...shiftOf(open([]), 0)) > 1e-3);
  });

  test("the free lining follows its rims' soft tissue, not its own carried shift", (): void => {
    const carried: IAutoMovieMeshMorphTarget = {
      name: "jawLeft",
      indices: [1, 2],
      positions: [0.009, 0, 0, 0.002, 0, 0],
      normals: null,
    };
    // Vertex 1, half on the jaw, follows rim vertex 2 by half its shift.
    const followers: IHumanFaceUnitsFollowers = {
      vertices: Int32Array.of(1),
      starts: Int32Array.of(0, 1),
      leaders: Int32Array.of(2),
      weights: Float64Array.of(0.5),
    };
    const left = prepareHumanJawTargets({
      jaw: JAW,
      method: "linear",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [carried],
      motions: new Map(),
      lining: [1],
      followers,
      shape,
    }).articulation.find((t) => t.name === "jawLeft");
    const rest: number[] = POSITIONS.slice(3, 6);
    const d: number[] = shiftOf(left!, 1);
    const moved: number[] = [0, 1, 2].map((a: number): number => rest[a]! + d[a]!);
    const joint: number[] = about(SIDE, [0, 0, 0], moved);
    const metaHuman: number[] = about(SIDE, JAW.channels[1]!.residual, rest);
    const soft: number[] = [0.001, 0, 0];
    for (let a: number = 0; a < 3; ++a)
      assert.ok(
        Math.abs(
          0.5 * moved[a]! +
            0.5 * joint[a]! -
            (0.5 * rest[a]! + 0.5 * metaHuman[a]! + soft[a]!),
        ) < 1e-12,
        `axis ${a}`,
      );
  });

  test("at jawOpen 1, lip gap matches incisor vertical travel minus measured lip follow within 0.5 mm", (): void => {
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
      jaw: JAW,
      method: "linear",
      positions,
      jawWeights: Float64Array.of(0, 1, 0, 0),
      carried: [{
        name: "jawOpen",
        indices: [0, 1],
        positions: [0, 0.005, 0, 0, -0.04, 0],
        normals: null,
      }],
      motions: new Map(),
      mouth,
      lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1),
      lipContact: (): number => mouth.stomion,
      followers: NO_FOLLOWERS,
      shape,
    }).articulation[0]!;
    const upperY: number = height + shiftOf(target, 0)[1]!;
    const lowerMoved: number[] = [0, 1, 2].map(
      (k: number): number => positions[3 + k]! + shiftOf(target, 1)[k]!,
    );
    const lowerY: number = about(OPEN, [0, 0, 0], lowerMoved)[1]!;
    const lipGapMm: number = (upperY - lowerY) * 1000;
    const expectedGapMm: number = -(0.947 - 0.045) * JAW.channels[0]!.incisorShift[1] * 1000;
    assert.ok(
      Math.abs(lipGapMm - expectedGapMm) < 0.5,
      `lip gap ${lipGapMm.toFixed(3)} mm differs from expected ${expectedGapMm.toFixed(3)} mm`,
    );
  });

  test("mouthClose remains an undriven direct facial morph alongside jaw_open_corrective", (): void => {
    // Applying a mouthClose morph target alongside jaw_open_corrective must keep
    // mouthClose as a direct facial morph (in `face`) rather than altering the
    // mandibular opening corrective in `articulation`.
    const result = prepareHumanJawTargets({
      jaw: JAW,
      method: "linear",
      positions: POSITIONS,
      jawWeights: WEIGHTS,
      carried: [
        { name: "jawOpen", indices: [1], positions: [0, -0.01, 0], normals: null },
      ],
      face: [
        { name: "mouthClose", indices: [0], positions: [0, -0.005, 0], normals: null },
      ],
      motions: new Map(),
      lining: [],
      followers: NO_FOLLOWERS,
      shape,
    });
    assert.ok(result.face.some((t) => t.name === "mouthClose"));
    assert.ok(!result.articulation.some((t) => t.name === "mouthClose"));
    assert.equal(result.articulation.find((t) => t.name === "jaw_open_corrective")?.driver?.bone, "jaw");
    assert.equal(result.face.find((t) => t.name === "mouthClose")?.driver, undefined);
  });

  test("chin skin below the lower vermilion border tracks full rigid jaw rotation without clamping at -mouth.lower", (): void => {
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
      jaw: JAW,
      method: "linear",
      positions,
      jawWeights: Float64Array.of(0, 1, 0, 0, 1),
      carried: [{
        name: "jawOpen",
        indices: [0, 1],
        positions: [0, 0.005, 0, 0, -0.04, 0],
        normals: null,
      }],
      motions: new Map(),
      mouth,
      lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1, 0),
      lipContact: (): number => mouth.stomion,
      followers: NO_FOLLOWERS,
      shape,
    }).articulation[0]!;
    const chinMoved: number[] = [0, 1, 2].map(
      (k: number): number => positions[12 + k]! + shiftOf(target, 4)[k]!,
    );
    const chinPosed: number[] = about(OPEN, [0, 0, 0], chinMoved);
    const chinRigid: number[] = about(OPEN, [0, 0, 0], positions.slice(12, 15));
    // Below `-mouth.lower`, lower-lip lag has faded to zero and the chin tracks
    // the exact rigid mandible turn about `jaw.pivot` in both X and Y, matching
    // the attached lower gum with zero step regardless of chin protrusion.
    const bulgeMm: number = (chinPosed[0]! - chinRigid[0]!) * 1000;
    const liftMm: number = (chinPosed[1]! - chinRigid[1]!) * 1000;
    assert.ok(
      Math.abs(bulgeMm) < 1e-6 && Math.abs(liftMm) < 1e-6,
      `chin offset (${bulgeMm.toFixed(6)}, ${liftMm.toFixed(6)}) mm relative to rigid mandible`,
    );
  });

  test("an open lip rim medial of the commissure follows the unpinched elliptical arc at its mesh ring step", (): void => {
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
      jaw: JAW,
      method: "linear",
      positions,
      jawWeights: Float64Array.of(0, 1, 0, 0, 0, 1, 0, 1),
      carried: [{
        name: "jawOpen",
        indices: [0, 1],
        positions: [0, 0.005, 0, 0, -0.04, 0],
        normals: null,
      }],
      motions: new Map(),
      mouth,
      lining: [],
      rimSides: Int8Array.of(1, -1, 1, 1, 1, -1, 1, -1),
      lipContact: (): number => mouth.stomion,
      followers: NO_FOLLOWERS,
      shape,
    }).articulation[0]!;
    const upperY: number = height + shiftOf(target, 6)[1]!;
    const lowerMoved: number[] = [0, 1, 2].map(
      (k: number): number => positions[21 + k]! + shiftOf(target, 7)[k]!,
    );
    const lowerY: number = about(OPEN, [0, 0, 0], lowerMoved)[1]!;
    const gapMm: number = (upperY - lowerY) * 1000;
    const s: number = zTest / width;
    const corner: number = 1 - Math.sqrt(Math.max(0, 1 - s * s));
    const expectedGapMm: number = -(0.947 - 0.045) * (1 - corner) * JAW.channels[0]!.incisorShift[1] * 1000;
    assert.ok(
      Math.abs(gapMm - expectedGapMm) < 0.05,
      `open lip gap 1 mm medial of commissure is ${gapMm.toFixed(3)} mm, expected elliptical ${expectedGapMm.toFixed(3)} mm`,
    );
  });

  test("viseme_PP keeps bilabial rim separation within 2 * HUMAN_MOUTH_CLOSED at adult head height after U16 weights and Float32 compaction", (): void => {
    // At y = 1.508 m, Float32 ULP is 2^-23 ~= 119.2 nm so Float32 rest
    // coordinates alone widen a 0.040000 mm fissure to 0.040054 mm (> 0.04 mm).
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> =
      createHumanSkinTubeFace();
    const x: number = mouth.front / 1000;
    const y: number = mouth.stomion / 1000;
    const halfGap: number = HUMAN_MOUTH_CLOSED / 1000;
    const positions: number[] = [
      // Pair 0 (midline rim, moved by carried shift)
      x, y + halfGap, 0,
      x, y - halfGap, 0,
      // Pair 1 (lateral rim, zero carried shift)
      x, y + halfGap, 0.01,
      x, y - halfGap, 0.01,
      // Inner lining vertices giving coupled oral transfer two valid triangles
      x - 0.002, y + 0.004, 0.005,
      x - 0.002, y - 0.004, 0.005,
    ];
    const restPositions: Float32Array = Float32Array.from(positions);
    assert.ok(
      (restPositions[1]! - restPositions[4]!) * 1000 > 2 * HUMAN_MOUTH_CLOSED,
      "fixture must reproduce Float32 rest gap widening above 0.04 mm",
    );

    const boneIndices: number[] = [
      0, 1, 0, 0,
      1, 0, 0, 0,
      0, 1, 0, 0,
      1, 0, 0, 0,
      0, 1, 0, 0,
      1, 0, 0, 0,
    ];
    const weights: number[] = [
      0.7, 0.3, 0, 0,
      0.7, 0.3, 0, 0,
      0.8, 0.2, 0, 0,
      0.8, 0.2, 0, 0,
      1, 0, 0, 0,
      1, 0, 0, 0,
    ];
    for (let v: number = 0; v < 6; ++v)
      quantizeSkinWeightRowU16(weights, weights, 4 * v, 4);
    function readJawWeight(v: number): number {
      let sum: number = 0;
      for (let k: number = 0; k < 4; ++k)
        if (boneIndices[4 * v + k] === 1) sum += weights[4 * v + k]!;
      return sum;
    }
    const jawWeights: Float64Array = Float64Array.from(
      { length: 6 },
      (_: unknown, v: number): number => readJawWeight(v),
    );
    const redistributeBase: (vertex: number, share: number) => number =
      prepareHumanJawRedistribution(0, 1, boneIndices, weights, 4);
    let writes: number = 0;
    let writesAtDispatch: number = 0;
    let completed: boolean = false;
    const redistributeJaw: (vertex: number, share: number) => number = (
      vertex: number,
      share: number,
    ): number => {
      ++writes;
      redistributeBase(vertex, share);
      quantizeSkinWeightRowU16(weights, weights, 4 * vertex, 4);
      return readJawWeight(vertex);
    };

    const ppRot: AutoMovieQuaternionTuple = turn([0, 0, -1], 2);
    const ppChannel: IHumanJawRig.IMotion = {
      ...JAW.channels[0]!,
      channel: "viseme_PP",
      flexion: 2,
      rotation: ppRot,
      residual: [0, 0, 0],
      incisorShift: [0, -0.003, 0],
    };
    const result: IHumanJawTargets =
      prepareHumanJawTargets({
        jaw: { ...JAW, channels: [JAW.channels[0]!, ppChannel] },
        method: "linear",
        mouth,
        positions,
        restPositions,
        indices: [0, 2, 4, 1, 5, 3],
        jawWeights,
        redistributeJaw,
        carried: [
          {
            name: "viseme_PP",
            indices: [0, 1],
            positions: [0, -0.002, 0, 0, 0.001, 0],
            normals: null,
          },
        ],
        motions: new Map(),
        lining: [4, 5],
        rimSides: Int8Array.of(1, -1, 1, -1, 0, 0),
        followers: NO_FOLLOWERS,
        shape,
        onSubStage(entry: IHumanSkinSubStageProfile): void {
          if (entry.subStage === "jawArticulation") completed = true;
        },
      }, (finish, advance): IHumanJawTargets => {
        assert.equal(completed, false);
        writesAtDispatch = writes;
        advance((): boolean => false);
        assert.equal(completed, false);
        let budget: number = 1;
        advance((): boolean => budget-- > 0);
        assert.equal(completed, false);
        advance((): boolean => true);
        assert.equal(completed, true);
        const remaining: IHumanJawTargets = finish();
        assert.equal(remaining.articulation.filter(
          (target): boolean => target.name === "viseme_PP",
        ).length, 1);
        assert.equal(completed, true);
        return remaining;
      });
    assert.ok(writesAtDispatch > 0);
    assert.equal(writes, writesAtDispatch);
    const openTarget: IAutoMovieMeshMorphTarget | undefined =
      result.articulation.find(
        (t: IAutoMovieMeshMorphTarget): boolean =>
          t.name === "jaw_open_corrective",
      );
    const ppTarget: IAutoMovieMeshMorphTarget = result.articulation.find(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === "viseme_PP",
    )!;
    const openWeight: number = ppChannel.flexion / JAW.channels[0]!.flexion;

    function posedAt(v: number): number[] {
      const dPp: number[] = shiftOf(ppTarget, v);
      const dOpen: number[] =
        openTarget === undefined ? [0, 0, 0] : shiftOf(openTarget, v);
      const moved: number[] = [0, 1, 2].map(
        (a: number): number =>
          restPositions[3 * v + a]! +
          Math.fround(dPp[a]!) +
          openWeight * Math.fround(dOpen[a]!),
      );
      const turned: number[] = about(ppRot, [0, 0, 0], moved);
      const w: number = readJawWeight(v);
      return [0, 1, 2].map(
        (a: number): number => (1 - w) * moved[a]! + w * turned[a]!,
      );
    }

    for (const [upper, lower] of [
      [0, 1],
      [2, 3],
    ] as const) {
      const pu: number[] = posedAt(upper);
      const pl: number[] = posedAt(lower);
      const separation: number = Math.hypot(
        pu[0]! - pl[0]!,
        pu[1]! - pl[1]!,
        pu[2]! - pl[2]!,
      );
      const roundedMm: number = Math.round(1e9 * separation) / 1e6;
      assert.ok(
        roundedMm <= 2 * HUMAN_MOUTH_CLOSED,
        `pair (${upper}, ${lower}) separation ${roundedMm} mm exceeds ${2 * HUMAN_MOUTH_CLOSED} mm`,
      );
    }
  });

  test("work-count guard: unrelated direct facial channels outside oral support skip oral transfer, harmonic solves, and redundant shape calls", (): void => {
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

    function runDirect(
      faceTargets: readonly IAutoMovieMeshMorphTarget[],
      liningField: IHumanJawTargetInput["liningField"],
    ): {
      directShapeCalls: number;
      directOralTransferApplies: number;
      directHarmonicSolves: number;
      faceOut: readonly IAutoMovieMeshMorphTarget[];
    } {
      let directShapeCalls: number = 0;
      let directOralTransferApplies: number = 0;
      let directHarmonicSolves: number = 0;
      const harmonicProfile: {
        patches: number;
        unknowns: number;
        edges: number;
        solves: number;
        iterations: number;
      } = {
        patches: 0,
        unknowns: 0,
        edges: 0,
        solves: 0,
        iterations: 0,
      };
      const result: ReturnType<typeof prepareHumanJawTargets> =
        prepareHumanJawTargets({
        jaw: { ...JAW, channels: [JAW.channels[0]!] },
        method: "dual-quaternion",
        positions,
        indices,
        mouth,
        jawWeights: Float64Array.of(0, 1, 0, 1, 0, 0, 0),
        carried: [],
        motions: new Map(),
        lining: [3],
        liningField,
        followers: NO_FOLLOWERS,
        shape,
        face: faceTargets,
        harmonicProfile,
        onSubStage: (entry: IHumanSkinSubStageProfile): void => {
          if (entry.subStage === "jawDirectFace" && entry.counts !== undefined) {
            directShapeCalls = entry.counts.shapeCalls ?? 0;
            directOralTransferApplies = entry.counts.oralTransferApplies ?? 0;
            directHarmonicSolves = entry.counts.harmonicSolves ?? 0;
          }
        },
      });
      return {
        directShapeCalls,
        directOralTransferApplies,
        directHarmonicSolves,
        faceOut: result.face,
      };
    }

    for (const emptyField of [undefined, null] as const) {
      const withUnrelated: ReturnType<typeof runDirect> = runDirect(
        [unrelatedWithNormals, unrelatedNoNormals],
        emptyField,
      );
      // Both unrelated channels are outside oral transfer support: zero oral transfers
      // and zero harmonic solves; only the channel lacking normals invokes `shape`.
      assert.equal(withUnrelated.directOralTransferApplies, 0);
      assert.equal(withUnrelated.directHarmonicSolves, 0);
      assert.equal(withUnrelated.directShapeCalls, 1);
      assert.equal(withUnrelated.faceOut[0], unrelatedWithNormals);
    }
  });
});
