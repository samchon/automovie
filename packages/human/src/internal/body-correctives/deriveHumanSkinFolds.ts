import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBodyWeightBinding } from "../body-weights/IHumanBodyWeightBinding";

/**
 * Place the folds of a Human's skin that a pose works.
 *
 * They are the crotch, the armpits, the backs of the knees and the groins. Each
 * lies where the skin is met from its joint in the fold's direction.
 *
 * A fold reaches as far as its limb is thick and long: across the limb by
 * shares of the way from the joint to the skin, along it by a share of the
 * segment, and across the crotch by a share of the way between the hips.
 *
 * Diffusion spreads by the square of the edge length per pass, and that square
 * falls with the vertex count of the same body. The passes grow by it.
 *
 * @param skin The bound skin, facing outward.
 * @param restBones The rest skeleton's resolved bones.
 * @reference Humanoit ab8ca9cfab (MIT), `src/body/creases.js`, `makeFairing`:
 *   each fold's share, extent and range of bend. The source writes the places and
 *   extents as metres of its own body. The shares are those extents on F1's
 *   skin, version 133, where they were judged. The source also evens the
 *   armpit and the crotch in every pose. Here both set in over its range for
 *   the groin, so the rest skin keeps its shape. The source's fold over the
 *   collar is left out: this skin has no
 *   crease there, and the passes cut a notch beside the neck.
 */
export function deriveHumanSkinFolds(
  skin: Pick<IHumanBodyWeightBinding, "positions" | "indices" | "coincident">,
  restBones: readonly IAutoMovieResolvedBone[],
): IAutoMovieMeshSkinCorrectives.IFolds {
  const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
    positions: skin.positions as number[],
    normals: null,
    uvs: null,
    indices: skin.indices as number[],
    skin: null,
  });
  const vertices: number = skin.coincident.reduce(
    (sum: number, first: number, v: number): number =>
      sum + (first === v ? 1 : 0),
    0,
  );

  const hips: number[] = placeOf("hips");
  const crotch: IMeeting = meet([hips[0]!, hips[1]!, 0], [0, -1, 0]);
  const places: IAutoMovieMeshSkinCorrectives.IFold[] = [
    {
      center: crotch.place,
      radius: {
        x: 1.163 * crotch.depth,
        y: 0.727 * crotch.depth,
        z: 0.259 * lengthOf("leftUpperLeg", "rightUpperLeg"),
      },
      share: 0.48,
      swings: [
        swing("leftUpperLeg", "hips", "leftLowerLeg"),
        swing("rightUpperLeg", "hips", "rightLowerLeg"),
      ],
      from: 0.3,
      to: 0.91,
    },
  ];
  for (const side of ["left", "right"] as const) {
    const arm: AutoMovieHumanoidBone = `${side}UpperArm`;
    const leg: AutoMovieHumanoidBone = `${side}UpperLeg`;
    const shin: AutoMovieHumanoidBone = `${side}LowerLeg`;
    const armpit: IMeeting = meet(placeOf(arm), [0, -1, 0]);
    const hollow: IMeeting = meet(placeOf(shin), [-1, 0, 0]);
    const groin: IMeeting = meet(placeOf(leg), [1, 0, 0]);
    places.push(
      {
        center: armpit.place,
        radius: {
          x: 1.055 * armpit.depth,
          y: 0.809 * armpit.depth,
          z: 0.63 * armpit.depth,
        },
        share: 0.75,
        swings: [swing(arm, "chest", `${side}LowerArm`)],
        from: 0.3,
        to: 0.91,
      },
      {
        center: hollow.place,
        radius: {
          x: 0.914 * hollow.depth,
          y: 0.213 * lengthOf(shin, `${side}Foot`),
          z: 1.286 * hollow.depth,
        },
        share: 0.57,
        swings: [swing(shin, leg, `${side}Foot`)],
        from: 0.45,
        to: 1.1,
      },
      {
        center: groin.place,
        radius: {
          x: 0.659 * groin.depth,
          y: 0.213 * lengthOf(leg, shin),
          z: 1.016 * groin.depth,
        },
        share: 0.42,
        swings: [swing(leg, "hips", shin)],
        from: 0.3,
        to: 0.91,
      },
    );
  }
  return {
    passes: Math.max(
      1,
      Math.round((SOURCE_PASSES * vertices) / SOURCE_VERTICES),
    ),
    places,
  };

  function boneOf(bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
    const found: IAutoMovieResolvedBone | undefined = restBones.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === bone,
    );
    if (found === undefined)
      throw new Error(`The skin's folds read "${bone}", which the rest lacks.`);
    return found;
  }

  function placeOf(bone: AutoMovieHumanoidBone): number[] {
    const { x, y, z }: IAutoMovieVector3 = boneOf(bone).worldPosition;
    return [x, y, z];
  }

  function lengthOf(
    from: AutoMovieHumanoidBone,
    to: AutoMovieHumanoidBone,
  ): number {
    const end: number[] = placeOf(to);
    return Math.hypot(
      ...placeOf(from).map((x: number, k: number): number => end[k]! - x),
    );
  }

  /** The skin first met from inside the body. */
  function meet(origin: number[], direction: number[]): IMeeting {
    const travel: number | null = caster.nearest(origin, direction, Infinity);
    if (travel === null)
      throw new Error("A fold's joint lies outside the skin.");
    const [x, y, z]: number[] = origin.map(
      (value: number, k: number): number => value + travel * direction[k]!,
    );
    return { place: { x: x!, y: y!, z: z! }, depth: travel };
  }

  /** A bone's turn away from its rest direction, towards its next joint. */
  function swing(
    bone: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone,
    tip: AutoMovieHumanoidBone,
  ): IAutoMovieMeshSkinCorrectives.ISwing {
    const { worldPosition: start, worldRotation }: IAutoMovieResolvedBone =
      boneOf(bone);
    const end: IAutoMovieVector3 = boneOf(tip).worldPosition;
    const { x, y, z }: IAutoMovieVector3 = Q.rotateVector(
      Q.inverse(worldRotation),
      { x: end.x - start.x, y: end.y - start.y, z: end.z - start.z },
    );
    const length: number = Math.hypot(x, y, z);
    return {
      bone,
      parent,
      axis: { x: x / length, y: y / length, z: z / length },
    };
  }
}

/**
 * Passes over the folds of a mesh of `SOURCE_VERTICES`.
 *
 * @reference Humanoit ab8ca9cfab (MIT), `src/body/creases.js`, `makeFairing`:
 *   the default of `passes`.
 */
const SOURCE_PASSES: number = 18;

/**
 * Vertices of the mesh those passes were set on, the first level of detail of
 * the Momentum Human Rig.
 *
 * @reference Meta MHR eaa6b64da2 (Apache-2.0),
 *   `tools/mhr_smpl_conversion/conversion.py`, `_NUM_VERTICES_MHR_LOD1`.
 */
const SOURCE_VERTICES: number = 18_439;

/** Where the skin is met from a joint, and how far from it. */
interface IMeeting {
  place: IAutoMovieVector3;
  depth: number;
}
