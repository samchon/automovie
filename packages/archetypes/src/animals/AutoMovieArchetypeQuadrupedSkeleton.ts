import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJointPose,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { ApplyQuadrupedCarrierPose } from "../internal/quadruped-placement/ApplyQuadrupedCarrierPose";
import { QuadrupedScapula } from "../internal/quadruped-anatomy/QuadrupedScapula";
import { prepareQuadrupedFrames } from "../internal/quadruped-placement/prepareQuadrupedFrames";

/** The animal's bars as an engine-readable named rigid skeleton. */
export namespace AutoMovieArchetypeQuadrupedSkeleton {
  /**
   * Every bone in the parent-first order a reader of {@link of} composes it:
   * the frames that reader returns and the joints it takes are lists with each
   * bone at its place here.
   */
  export const BONES: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
    "trunk",
    "hindquarters",
    "neck",
    "leftForeScapula",
    "rightForeScapula",
    "tail",
    "leftHindFemur",
    "rightHindFemur",
    "head",
    "leftForeHumerus",
    "rightForeHumerus",
    "leftHindTibia",
    "rightHindTibia",
    "leftForeRadius",
    "rightForeRadius",
    "leftHindCannon",
    "rightHindCannon",
    "leftForeCannon",
    "rightForeCannon",
    "leftHindPastern",
    "rightHindPastern",
    "leftForePastern",
    "rightForePastern",
  ];

  /** Each bone's place in {@link BONES}. */
  export const INDEX: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Bone, number>
  > = {
    trunk: 0,
    hindquarters: 1,
    neck: 2,
    leftForeScapula: 3,
    rightForeScapula: 4,
    tail: 5,
    leftHindFemur: 6,
    rightHindFemur: 7,
    head: 8,
    leftForeHumerus: 9,
    rightForeHumerus: 10,
    leftHindTibia: 11,
    rightHindTibia: 12,
    leftForeRadius: 13,
    rightForeRadius: 14,
    leftHindCannon: 15,
    rightHindCannon: 16,
    leftForeCannon: 17,
    rightForeCannon: 18,
    leftHindPastern: 19,
    rightHindPastern: 20,
    leftForePastern: 21,
    rightForePastern: 22,
  };

  /**
   * Read the built links into the shared generic rig representation.
   *
   * @param source The animal as its producer built it: the parts every
   *   sample of it keeps in order.
   * @returns The reader of an animal built from the closed quadruped bone
   *   vocabulary, with the barrel its producer published: independent
   *   parent-local neutral data with explicitly unknown anatomical limits.
   *   The reader refuses an animal that is no quadruped's and throws a
   *   `RangeError` for a missing bone part or transform.
   */
  export function prepareOf(
    source: Pick<AutoMovieArchetype, "parts">,
  ): (
    animal: Pick<AutoMovieArchetype, "id" | "archetype" | "record" | "parts">,
  ) => IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> {
    const framesOf: ReturnType<typeof prepareQuadrupedFrames> =
      prepareQuadrupedFrames(source, BONES);
    const axes: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
      x: 0,
      y: 0,
      z: 0,
    });
    const parents: (AutoMovieArchetypeQuadrupedBody.Bone | null)[] = BONES.map(
      () => null,
    );
    parents[INDEX.hindquarters] = "trunk";
    parents[INDEX.neck] = "trunk";
    parents[INDEX.head] = "neck";
    parents[INDEX.tail] = "hindquarters";
    parents[INDEX.leftForeScapula] = "trunk";
    parents[INDEX.rightForeScapula] = "trunk";
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb];
      for (let index: number = 0; index < chain.length; index++)
        parents[INDEX[chain[index]!]] =
          index === 0
            ? limb === "leftFore" || limb === "rightFore"
              ? QuadrupedScapula.BONES[limb]
              : "hindquarters"
            : chain[index - 1]!;
    }
    const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
      "trunk",
      "hindquarters",
      "neck",
      "head",
      "tail",
      ...Object.values(QuadrupedScapula.BONES),
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): AutoMovieArchetypeQuadrupedBody.Bone[] =>
          [...AutoMovieArchetypeQuadrupedBody.BONES[limb]],
      ),
    ];
    return (animal): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> => {
      const frames: readonly IAutoMovieTransform[] = framesOf(animal);
      const inverses: readonly IAutoMovieTransform["rotation"][] = frames.map(
        (frame: IAutoMovieTransform): IAutoMovieTransform["rotation"] =>
          AutoMovieEngineQuaternion.inverse(frame.rotation),
      );
      return {
        id: `${animal.id}/quadruped`,
        bones: bones.map(
          (bone: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number] => {
            const parent: AutoMovieArchetypeQuadrupedBody.Bone | null = parents[INDEX[bone]]!;
            const frame: IAutoMovieTransform = frames[INDEX[bone]]!;
            const base: IAutoMovieTransform = parent === null ? axes : frames[INDEX[parent]]!;
            const inverse: IAutoMovieTransform["rotation"] = parent === null ? axes.rotation : inverses[INDEX[parent]]!;
            return {
              bone,
              parent,
              rest: {
                translation: AutoMovieEngineQuaternion.rotateVector(
                  inverse,
                  AutoMovieEngineVector3.subtract(frame.translation, base.translation),
                ),
                rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
                scale: { ...frame.scale },
              },
              joint: {
                type: "spherical",
                axes: {
                  flexion: { x: 1, y: 0, z: 0 },
                  abduction: { x: 0, y: 0, z: 1 },
                  twist: { x: 0, y: 1, z: 0 },
                },
                // The anatomical limits are not measured yet.
                limit: { type: "free" },
              },
            };
          },
        ),
      };
    };
  }

  /**
   * Pose an animal's real links and explicitly attached parts/contacts by
   * generic FK.
   *
   * @param animal The independent rest animal; it is not changed.
   * @param joints Current degree rotations, each at its bone's place in
   *   {@link BONES}; absent bones stay at neutral.
   * @param parts A carrier for every non-bone part, such as ears, tack or a
   *   hump.
   * @param contacts A carrier for every affordance; no contact is left behind
   *   by inference.
   * @param root Optional rigid model-space placement of the complete rig.
   * @returns A new model with moved links, accessories and contact frames.
   * @throws {RangeError} For incomplete/unknown carriers or an inadmissible
   *   rig/query.
   */
  export function pose<Id extends string, Dimension extends string>(
    animal: AutoMovieArchetype<Id, Dimension>,
    joints: readonly (Rotation | undefined)[],
    parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
    root?: IAutoMovieTransform,
  ): AutoMovieArchetype<Id, Dimension> {
    const rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> =
      prepareOf(animal)(animal);
    const reader: IAutoMovieArticulatedRigReader<AutoMovieArchetypeQuadrupedBody.Bone> =
      AutoMovieEngineKinematics.prepareArticulatedRig(rig);
    const whole: IAutoMovieArticulatedRigReader.IDemand = reader.demand();
    return apply(
      animal,
      whole.read(),
      whole.read(joints, root),
      parts,
      contacts,
    );
  }

  /**
   * Emit parts and source contacts from two complete admitted FK states.
   *
   * @param animal Source model, unchanged; null accessory transforms mean
   *   identity.
   * @param rest Complete neutral frames of this source's quadruped tree, each
   *   at its bone's place in {@link BONES}.
   * @param posed Complete current frames of that same admitted tree, placed
   *   alike.
   * @param parts Explicit carrier for every non-bone part.
   * @param contacts Explicit carrier for every original affordance.
   * @returns A model owning new part geometry/transforms and current contact
   *   frames.
   * @throws {RangeError} For incomplete vocabularies, missing/unknown carriers
   *   or non-rigid frames.
   */
  export function apply<Id extends string, Dimension extends string>(
    animal: AutoMovieArchetype<Id, Dimension>,
    rest: readonly (IAutoMovieTransform | undefined)[],
    posed: readonly (IAutoMovieTransform | undefined)[],
    parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ): AutoMovieArchetype<Id, Dimension> {
    return ApplyQuadrupedCarrierPose.emit(animal, rest, posed, parts, contacts);
  }
}

/** Local degree rotations without borrowing a humanoid bone slot. */
type Rotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;
