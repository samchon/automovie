import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJointPose,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { ApplyQuadrupedCarrierPose } from "./quadruped/ApplyQuadrupedCarrierPose";
import { QuadrupedBarrel } from "./quadruped/QuadrupedBarrel";
import { QuadrupedScapula } from "./quadruped/QuadrupedScapula";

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
    // Each bone's place among the parts and its parent, at the bone's place in BONES.
    const links: { place: number; parent: AutoMovieArchetypeQuadrupedBody.Bone | null }[] = [];
    for (const bone of BONES) {
      links[INDEX[bone]] = {
        place: source.parts.findIndex(
          (part: IAutoMovieModelPart): boolean => part.id === bone,
        ),
        parent: null,
      };
    }
    links[INDEX.hindquarters]!.parent = "trunk";
    links[INDEX.neck]!.parent = "trunk";
    links[INDEX.head]!.parent = "neck";
    links[INDEX.tail]!.parent = "hindquarters";
    links[INDEX.leftForeScapula]!.parent = "trunk";
    links[INDEX.rightForeScapula]!.parent = "trunk";
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb];
      for (let index: number = 0; index < chain.length; index++)
        links[INDEX[chain[index]!]]!.parent =
          index === 0
            ? limb === "leftFore" || limb === "rightFore"
              ? QuadrupedScapula.BONES[limb]
              : "hindquarters"
            : chain[index - 1]!;
    }
    return (
      animal: Pick<AutoMovieArchetype, "id" | "archetype" | "record" | "parts">,
    ): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> =>
      read(animal);

    function read(
      animal: Pick<AutoMovieArchetype, "id" | "archetype" | "record" | "parts">,
    ): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> {
    const frames: (IAutoMovieTransform | undefined)[] = [];
    const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
      "trunk",
      "hindquarters",
      "neck",
      "head",
      "tail",
      ...Object.values(QuadrupedScapula.BONES),
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
        (
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
          ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
        ],
      ),
    ];
    return {
      id: `${animal.id}/quadruped`,
      bones: bones.map(
        (
          bone: AutoMovieArchetypeQuadrupedBody.Bone,
        ): IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number] => {
          const parent: AutoMovieArchetypeQuadrupedBody.Bone | null =
            links[INDEX[bone]]!.parent;
          const frame: IAutoMovieTransform = frameOf(bone);
          const base: IAutoMovieTransform =
            parent === null
              ? AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 })
              : frameOf(parent);
          const inverse: IAutoMovieTransform["rotation"] =
            AutoMovieEngineQuaternion.inverse(base.rotation);
          return {
            bone,
            parent,
            rest: {
              translation: AutoMovieEngineQuaternion.rotateVector(
                inverse,
                AutoMovieEngineVector3.subtract(
                  frame.translation,
                  base.translation,
                ),
              ),
              rotation: AutoMovieEngineQuaternion.multiply(
                inverse,
                frame.rotation,
              ),
              scale: { ...frame.scale },
            },
            joint: {
              type: "spherical",
              axes: {
                flexion: { x: 1, y: 0, z: 0 },
                abduction: { x: 0, y: 0, z: 1 },
                twist: { x: 0, y: 1, z: 0 },
              },
              // The anatomical limits are not measured yet: unbounded.
              limit: { type: "free" },
            },
          };
        },
      ),
    };

    /*
     * A bar can be read as a link and as several links' parent. Derive its
     * model-space frame once for this input pose.
     */
    function frameOf(
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
    ): IAutoMovieTransform {
      let frame: IAutoMovieTransform | undefined = frames[INDEX[bone]];
      if (frame === undefined) {
        frame = readFrame(bone);
        frames[INDEX[bone]] = frame;
      }
      return frame;
    }

    /*
     * The part owns its link frame; missing geometry is not rebuilt from
     * defaults.
     */
    function readFrame(
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
    ): IAutoMovieTransform {
      const barrel: QuadrupedBarrel.IBar | undefined = QuadrupedBarrel.find(
        animal,
        bone,
      );
      if (barrel !== undefined)
        return {
          translation: barrel.from,
          rotation: { ...barrel.frame.rotation },
          scale: { ...barrel.frame.scale },
        };
      const part: IAutoMovieModelPart | undefined =
        animal.parts[links[INDEX[bone]]!.place];
      if (part?.transform === undefined || part.transform === null)
        throw new RangeError(`The quadruped has no transformed ${bone} part`);
      const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
      if (
        geometry.type !== "primitive" ||
        (geometry.shape.type !== "cylinder" &&
          geometry.shape.type !== "capsule")
      )
        throw new RangeError(
          `The quadruped ${bone} is not an actual rigid bar`,
        );
      return {
        translation: AutoMovieEngineVector3.subtract(
          part.transform.translation,
          AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, {
            x: 0,
            y: geometry.shape.height / 2,
            z: 0,
          }),
        ),
        rotation: { ...part.transform.rotation },
        scale: { ...part.transform.scale },
      };
    }
    }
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
    parts: Readonly<Record<string, AutoMovieArchetypeQuadrupedBody.Bone>>,
    contacts: Readonly<Record<string, AutoMovieArchetypeQuadrupedBody.Bone>>,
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
    parts: Readonly<Record<string, AutoMovieArchetypeQuadrupedBody.Bone>>,
    contacts: Readonly<Record<string, AutoMovieArchetypeQuadrupedBody.Bone>>,
  ): AutoMovieArchetype<Id, Dimension> {
    return ApplyQuadrupedCarrierPose.emit(animal, rest, posed, parts, contacts);
  }
}

/** Local degree rotations without borrowing a humanoid bone slot. */
type Rotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;
