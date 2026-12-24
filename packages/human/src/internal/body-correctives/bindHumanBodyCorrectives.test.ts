import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHelperBone,
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { Matrix4, Quaternion, Vector3 } from "three";
import { describe, test } from "vitest";

import { deriveHumanBodyRig } from "../body-rig/deriveHumanBodyRig";
import { HUMAN_BODY_WEIGHTS_SOMA } from "../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "../body-weights/IHumanBodyWeightBinding";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import type { IHumanBodyWeightTemplate } from "../body-weights/IHumanBodyWeightTemplate";
import { createHumanBodyWeightDenseRows } from "../body-weights/createHumanBodyWeightDenseRows";
import { decodeHumanBodyWeightSource } from "../body-weights/decodeHumanBodyWeightSource";
import { packHumanBodySkinWeights } from "../body-weights/packHumanBodySkinWeights";
import { transferHumanBodyWeights } from "../body-weights/transferHumanBodyWeights";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import { bindHumanBodyCorrectives } from "./bindHumanBodyCorrectives";
import { decodeHumanBodyCorrectiveSource } from "./decodeHumanBodyCorrectiveSource";

const { joints: JOINTS, palette: PALETTE } = HUMAN_BODY_WEIGHTS_SOMA;
const TEMPLATE: IHumanBodyWeightTemplate = decodeHumanBodyWeightSource(
  HUMAN_BODY_WEIGHTS_SOMA,
);
const COUNT: number = TEMPLATE.positions.length / 3;

/** One body of the source: its joints and its surface in the bind pose. */
interface IBody {
  places: Vector3[];
  surface: Float64Array;
}

/** One deep bend: the joint's carrier and the axis it turns about. */
interface IBend {
  bone: string;
  axis: (places: readonly Vector3[]) => Vector3;
  angle: number;
}

/** The joint that rides a bone, the first in the template's order. */
function jointOf(bone: string): number {
  return JOINTS.findIndex(
    ({ carrier, parent }: IHumanBodyWeightSource.IJoint): boolean =>
      carrier === bone && parent >= 0,
  );
}

function spanOf(places: readonly Vector3[], from: string, to: string): Vector3 {
  return places[jointOf(to)]!.clone().sub(places[jointOf(from)]!);
}

/**
 * A body of other proportions, as `SOMALayer` makes one from bone scales
 * (`soma/body/soma.py`, `_apply_target_bone_scales`): the joints' offsets from
 * their parents scale and the surface follows by its weights.
 */
function build(scales: readonly [pattern: RegExp, scale: number][]): IBody {
  const places: Vector3[] = [];
  JOINTS.forEach(
    ({ carrier, parent, position }: IHumanBodyWeightSource.IJoint): void => {
      const place: Vector3 = new Vector3(...position);
      if (parent < 0) {
        places.push(place);
        return;
      }
      const scale: number =
        scales.find(([pattern]: readonly [RegExp, number]): boolean =>
          pattern.test(carrier),
        )?.[1] ?? 1;
      places.push(
        place
          .sub(new Vector3(...JOINTS[parent]!.position))
          .multiplyScalar(scale)
          .add(places[parent]!),
      );
    },
  );
  const moves: Matrix4[] = places.map(
    (place: Vector3, j: number): Matrix4 =>
      new Matrix4().setPosition(
        place.clone().sub(new Vector3(...JOINTS[j]!.position)),
      ),
  );
  return { places, surface: blend(Float64Array.from(TEMPLATE.positions), moves) };
}

/** Linear blending by the template's own joints and rows. */
function blend(surface: Float64Array, moves: readonly Matrix4[]): Float64Array {
  const out: Float64Array = new Float64Array(surface.length);
  const { starts, slots, weights } = TEMPLATE.joints;
  for (let v: number = 0; v < COUNT; ++v) {
    const sum: Vector3 = new Vector3();
    let total: number = 0;
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
      sum.addScaledVector(
        new Vector3().fromArray(surface, 3 * v).applyMatrix4(moves[slots[k]!]!),
        weights[k]!,
      );
      total += weights[k]!;
    }
    sum.divideScalar(total).toArray(out, 3 * v);
  }
  return out;
}

/** Each joint's motion from the bind pose when one joint and its chain bend. */
function moveJoints(
  places: readonly Vector3[],
  { bone, axis }: IBend,
  angle: number,
): Matrix4[] {
  const bent: number = jointOf(bone);
  const centre: Vector3 = places[bent]!;
  const turn: Matrix4 = new Matrix4()
    .makeTranslation(centre)
    .multiply(new Matrix4().makeRotationAxis(axis(places).normalize(), angle))
    .multiply(new Matrix4().makeTranslation(centre.clone().negate()));
  return JOINTS.map((_: IHumanBodyWeightSource.IJoint, j: number): Matrix4 => {
    for (let k: number = j; k >= 0; k = JOINTS[k]!.parent)
      if (k === bent) return turn;
    return new Matrix4();
  });
}

/**
 * The source's own output, `SOMALayer.pose` with and without its correctives:
 * `CorrectivesMLP.forward` on the joints' local rotations, added to the bind
 * surface before its joints are blended.
 */
function pose(body: IBody, moves: readonly Matrix4[], corrected: boolean): Float64Array {
  const surface: Float64Array = body.surface.slice();
  if (corrected) {
    const { hidden, output } = decodeHumanBodyCorrectiveSource(
      HUMAN_BODY_CORRECTIVES_SOMA,
    );
    const bound: Matrix4[] = JOINTS.map(
      ({ rotation }: IHumanBodyWeightSource.IJoint): Matrix4 =>
        new Matrix4().makeRotationFromQuaternion(new Quaternion(...rotation)),
    );
    const posed: Matrix4[] = bound.map(
      (matrix: Matrix4, j: number): Matrix4 =>
        new Matrix4().extractRotation(moves[j]!).multiply(matrix),
    );
    const input: number[] = HUMAN_BODY_CORRECTIVES_SOMA.inputs.flatMap(
      (j: number): number[] => {
        const p: number = JOINTS[j]!.parent;
        const local = (world: readonly Matrix4[]): Matrix4 =>
          world[p]!.clone().transpose().multiply(world[j]!);
        // Three stores columns, so rows of the first two are read across.
        const m: number[] = local(bound).transpose().multiply(local(posed)).elements;
        return [m[0]! - 1, m[4]!, m[1]!, m[5]! - 1, m[2]!, m[6]!];
      },
    );
    for (let unit: number = 0; unit + 1 < hidden.starts.length; ++unit) {
      let z: number = 0;
      for (let k: number = hidden.starts[unit]!; k < hidden.starts[unit + 1]!; ++k)
        z += input[hidden.columns[k]!]! * hidden.values[k]!;
      z = Math.max(0, z);
      for (let k: number = output.starts[unit]!; k < output.starts[unit + 1]!; ++k)
        surface[output.columns[k]!]! += z * output.values[k]!;
    }
  }
  return blend(surface, moves);
}

/** Our bones at a pose, each with a rest frame of its own. */
function bonesAt(
  places: readonly Vector3[],
  moves: readonly Matrix4[],
): IAutoMovieResolvedBone[] {
  return (Object.keys(HUMAN_BODY_WEIGHTS_SOMA.landmarks) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone, i: number): IAutoMovieResolvedBone => {
      const j: number = jointOf(bone);
      const { x, y, z }: Vector3 = places[j]!.clone().applyMatrix4(moves[j]!);
      const turn: Quaternion = new Quaternion()
        .setFromRotationMatrix(new Matrix4().extractRotation(moves[j]!))
        .multiply(
          new Quaternion().setFromAxisAngle(
            new Vector3(1, 2, 3).normalize(),
            0.37 * i,
          ),
        );
      const worldRotation = { x: turn.x, y: turn.y, z: turn.z, w: turn.w };
      return {
        bone,
        localRotation: worldRotation,
        worldPosition: { x, y, z },
        worldRotation,
      };
    },
  );
}

/** Rig a surface as the skin preparation does, from its rest bones alone. */
function rig(
  surface: Float64Array,
  rest: readonly IAutoMovieResolvedBone[],
): (posed: readonly IAutoMovieResolvedBone[]) => Float64Array {
  const helpers: IAutoMovieHelperBone[] = deriveHumanBodyRig(rest);
  const palette: AutoMovieSkinJoint[] = [...PALETTE];
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map((joint: AutoMovieSkinJoint, i: number) => [joint, i]),
  );
  const binding: IHumanBodyWeightBinding = {
    positions: Array.from(surface),
    normals: Array.from(shade(surface)),
    indices: TEMPLATE.indices,
    jointPositions: new Map(
      rest.map(
        ({
          bone,
          worldPosition: { x, y, z },
        }: IAutoMovieResolvedBone): [AutoMovieSkinJoint, AutoMovieVector3Tuple] => [
          bone,
          [x, y, z],
        ],
      ),
    ),
    coincident: Int32Array.from({ length: COUNT }, (_: unknown, v: number) => v),
    palette,
    paletteIndex,
    boneIndices: new Array<number>(4 * COUNT).fill(0),
    weights: new Array<number>(4 * COUNT).fill(0),
    rows: createHumanBodyWeightDenseRows(COUNT),
  };
  const registration: IHumanBodyTemplateRegistration =
    transferHumanBodyWeights(binding)!;
  const boneIndices: number[] = [];
  const weights: number[] = [];
  packHumanBodySkinWeights({
    ...binding,
    boneIndices: Array.from(binding.boneIndices),
    weights: Array.from(binding.weights),
    slots: 8,
    outBoneIndices: boneIndices,
    outWeights: weights,
  });
  const correctives: IAutoMovieMeshSkinCorrectives = bindHumanBodyCorrectives(
    binding,
    rest,
    registration,
  );
  const mesh: IAutoMovieMesh = {
    positions: Array.from(surface),
    normals: null,
    uvs: null,
    indices: TEMPLATE.indices,
    skin: { joints: palette, influences: 8, boneIndices, weights, correctives },
  };
  const place: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
    AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest, helpers);
  return (posed: readonly IAutoMovieResolvedBone[]): Float64Array =>
    place(posed, new Float64Array(surface.length));
}

/** Area-weighted unit vertex normals. */
function shade(surface: Float64Array): Float64Array {
  const out: Float64Array = new Float64Array(surface.length);
  const { indices } = TEMPLATE;
  const at = (v: number): Vector3 => new Vector3().fromArray(surface, 3 * v);
  for (let t: number = 0; t < indices.length; t += 3) {
    const corners: number[] = indices.slice(t, t + 3);
    const [a, b, c] = corners.map(at) as [Vector3, Vector3, Vector3];
    const normal: Vector3 = b.sub(a).cross(c.sub(a));
    for (const v of corners)
      new Vector3().fromArray(out, 3 * v).add(normal).toArray(out, 3 * v);
  }
  for (let v: number = 0; v < COUNT; ++v)
    new Vector3().fromArray(out, 3 * v).normalize().toArray(out, 3 * v);
  return out;
}

/** The vertices that the bend moves and the head does not hold. */
const BODY: readonly number[] = Array.from({ length: COUNT }, (_, v: number) => v).filter(
  (v: number): boolean => {
    const { starts, slots } = TEMPLATE;
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k)
      if (PALETTE[slots[k]!] === "head") return false;
    return true;
  },
);

/** The mean and the largest distance between two surfaces, in millimetres. */
function compare(a: Float64Array, b: Float64Array): [mean: number, largest: number] {
  const gaps: number[] = BODY.map(
    (v: number): number =>
      1000 *
      Math.hypot(
        a[3 * v]! - b[3 * v]!,
        a[3 * v + 1]! - b[3 * v + 1]!,
        a[3 * v + 2]! - b[3 * v + 2]!,
      ),
  );
  return [
    gaps.reduce((sum: number, x: number): number => sum + x, 0) / gaps.length,
    gaps.reduce((high: number, x: number): number => Math.max(high, x), 0),
  ];
}

const BENDS: Readonly<Record<string, IBend>> = {
  elbow: {
    bone: "rightLowerArm",
    axis: (places) =>
      spanOf(places, "rightUpperArm", "rightLowerArm").cross(
        spanOf(places, "rightLowerArm", "rightHand"),
      ),
    angle: 2.2,
  },
  knee: {
    bone: "rightLowerLeg",
    axis: (places) =>
      spanOf(places, "rightUpperLeg", "rightLowerLeg").cross(
        spanOf(places, "rightLowerLeg", "rightFoot"),
      ),
    angle: 2.2,
  },
  hip: {
    bone: "rightUpperLeg",
    axis: (places) =>
      spanOf(places, "rightUpperLeg", "rightLowerLeg").cross(new Vector3(1, 0, 0)),
    angle: 1.8,
  },
  shoulder: {
    bone: "rightUpperArm",
    axis: (places) =>
      spanOf(places, "rightUpperArm", "rightLowerArm").cross(new Vector3(0, 1, 0)),
    angle: 1.7,
  },
};

const ARM: RegExp = /(UpperArmTwist|LowerArm|Hand$)/u;
const LEG: RegExp = /(UpperLegTwist|LowerLeg|Foot$)/u;
const BODIES: Readonly<Record<string, IBody>> = {
  template: build([]),
  longLimbed: build([
    [ARM, 1.15],
    [LEG, 1.2],
  ]),
  shortLimbed: build([
    [ARM, 0.85],
    [LEG, 0.75],
    [/(spine|[cC]hest|neck)$/u, 1.1],
    [/(Shoulder|UpperArm)$/u, 1.2],
  ]),
};

test("the face stays where its attachments and eyes sit", (): void => {
  const body: IBody = BODIES.template!;
  // The head carries the template's head, jaw and eye joints.
  const eyes: Vector3[] = body.places.filter(
    (_: Vector3, j: number): boolean => JOINTS[j]!.carrier === "head",
  );
  const near: number[] = Array.from({ length: COUNT }, (_, v: number) => v).filter(
    (v: number): boolean =>
      eyes.some(
        (eye: Vector3): boolean =>
          new Vector3().fromArray(body.surface, 3 * v).distanceTo(eye) < 0.03,
      ),
  );
  assert.ok(near.length > 100);
  for (const bone of ["neck", "upperChest", "leftShoulder", "leftUpperArm"])
    for (const axis of [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)])
      for (const angle of [-0.8, 0.8]) {
        const bend: IBend = { bone, axis: () => axis.clone(), angle };
        const moves: Matrix4[] = moveJoints(body.places, bend, angle);
        const [corrected, plain]: Float64Array[] = [true, false].map(
          (on: boolean): Float64Array => pose(body, moves, on),
        );
        const far: number = near.reduce(
          (high: number, v: number): number =>
            Math.max(
              high,
              new Vector3()
                .fromArray(corrected!, 3 * v)
                .distanceTo(new Vector3().fromArray(plain!, 3 * v)),
            ),
          0,
        );
        // Lids and lips keep their contact on rigid eyes and teeth.
        assert.ok(far < 5e-5, `${bone} moves the face by ${far} m`);
      }
});

describe("a deep bend agrees with SOMA-X's own output", (): void => {
  const still: Matrix4[] = JOINTS.map((): Matrix4 => new Matrix4());

  /**
   * A body of other proportions has no vertex to vertex match with the
   * template, so near sheets such as the armpit's can read each other's
   * joints. The network must still account for most of what it corrects.
   */
  function approaches(ours: Float64Array, body: IBody, moves: Matrix4[]): void {
    const expected: Float64Array = pose(body, moves, true);
    const [mean, largest] = compare(ours, expected);
    const [without, farthest] = compare(pose(body, moves, false), expected);
    assert.ok(mean < without / 2, `${mean} mm on average of ${without} mm`);
    assert.ok(largest < farthest, `${largest} mm at most of ${farthest} mm`);
  }

  test("the template's own body reproduces it", (): void => {
    const body: IBody = BODIES.template!;
    const place = rig(body.surface, bonesAt(body.places, still));
    for (const [name, bend] of Object.entries(BENDS)) {
      const moves: Matrix4[] = moveJoints(body.places, bend, bend.angle);
      const expected: Float64Array = pose(body, moves, true);
      const [, largest] = compare(place(bonesAt(body.places, moves)), expected);
      // Eight influences per vertex leave 5 micrometres at the hip.
      assert.ok(largest < 0.01, `${name} differs by ${largest} mm`);
      // Without the network the joint caves in by centimetres.
      assert.ok(compare(pose(body, moves, false), expected)[1] > 25, name);
    }
  });

  test("small abductions keep shoulder and hip normals facing the source", (): void => {
    const body: IBody = BODIES.template!;
    const place = rig(body.surface, bonesAt(body.places, still));
    for (const side of ["left", "right"])
      for (const segment of ["Arm", "Leg"])
        for (const degrees of [10, 15]) {
          const bone: string = side + "Upper" + segment;
          const bend: IBend = {
            bone,
            axis: (places) =>
              new Vector3(-Math.sign(places[jointOf(bone)]!.z), 0, 0),
            angle: (degrees * Math.PI) / 180,
          };
          const moves: Matrix4[] = moveJoints(body.places, bend, bend.angle);
          const expected: Float64Array = shade(pose(body, moves, true));
          const actual: Float64Array = shade(place(bonesAt(body.places, moves)));
          for (const v of BODY) {
            const normal = new Vector3().fromArray(expected, 3 * v);
            if (normal.lengthSq() === 0) continue;
            assert.ok(
              normal.dot(new Vector3().fromArray(actual, 3 * v)) > 0,
              `${bone} at ${degrees} degrees reversed normal ${v}`,
            );
          }
        }
  });

  test("bodies of other proportions follow it", (): void => {
    for (const body of [BODIES.longLimbed!, BODIES.shortLimbed!]) {
      const place = rig(body.surface, bonesAt(body.places, still));
      for (const bend of Object.values(BENDS)) {
        const moves: Matrix4[] = moveJoints(body.places, bend, bend.angle);
        approaches(place(bonesAt(body.places, moves)), body, moves);
      }
    }
  });

  test("a body measured with a bent joint keeps that rest and follows it from there", (): void => {
    const body: IBody = BODIES.longLimbed!;
    for (const bend of Object.values(BENDS)) {
      const start: Matrix4[] = moveJoints(body.places, bend, 0.5);
      const surface: Float64Array = pose(body, start, true);
      const rest: IAutoMovieResolvedBone[] = bonesAt(body.places, start);
      const place = rig(surface, rest);
      assert.ok(compare(place(rest), surface)[1] < 1e-9);
      const moves: Matrix4[] = moveJoints(body.places, bend, bend.angle);
      approaches(place(bonesAt(body.places, moves)), body, moves);
    }
  });
});
