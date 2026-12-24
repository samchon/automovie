import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IRig } from "../performance/retainedRigs";
import { addTurns } from "./addTurns";
import type { prepareAdditions } from "./prepareAdditions";

/** The bones of each limb from its root to its end, and the part that a contact names. */
const LIMBS: readonly { readonly limb: AutoMovieHumanLimb; readonly bones: readonly [Bone, Bone, Bone] }[] = [
  { limb: "leftLeg", bones: ["leftUpperLeg", "leftLowerLeg", "leftFoot"] },
  { limb: "rightLeg", bones: ["rightUpperLeg", "rightLowerLeg", "rightFoot"] },
  { limb: "leftArm", bones: ["leftUpperArm", "leftLowerArm", "leftHand"] },
  { limb: "rightArm", bones: ["rightUpperArm", "rightLowerArm", "rightHand"] },
];

/**
 * Lay the breath, the unrest and the carriage of a performer over the pose that
 * the actions gave.
 *
 * What the body holds stays: a planted foot and a limb that an action has placed
 * are fitted again to where the actions had them. The pelvis comes down as far as
 * a planted leg needs, and what the limbs still cannot follow is left out of the sum.
 *
 * @reference Wolfire Games Overgrowth (`Data/Scripts/aschar.as`, the hips lowered to the planted legs before each leg is solved)
 */
export function wearLayers(props: wearLayers.IProps): ApplyGoals {
  const { rig, added, contacts, under, terminal, fit } = props;
  return (instant, owner) => {
    const stated: ReturnType<ApplyGoals> | undefined = under?.(instant, owner);
    if (stated && !stated.success) return stated;
    const subject: Reader.ISubject = stated?.value ?? owner;
    const { bones, root } = subject;
    if (!bones || !rig.resolve || !rig.skeleton)
      return { success: true, value: subject };
    const { joints, pelvis } = added.at(instant.filmSecond);
    if (!joints.size && !V.length(pelvis))
      return { success: true, value: subject };

    const { filmSecond } = instant;
    const left: boolean = instant.side === "left" ||
      (instant.side === undefined &&
      filmSecond === terminal);
    const held = LIMBS.filter(({ limb, bones: [, , end] }) => subject.limbs.some((
      own,
    ) => own.limb === limb) ||
      contacts.some((contact) => contact.part === end &&
        (left ? contact.start < filmSecond && filmSecond <= contact.end : contact.start <= filmSecond && filmSecond < contact.end)));
    const pose: IAutoMoviePose = subject.motion?.pose ??
      { skeleton: rig.skeleton.id, root: null, joints: [] };
    const place = Rigid.prepareCompose(root);

    let share: number = 1;
    for (let step = 0; step <= HALVINGS; ++step) {
      const worn: Reader.ISubject | null = wear(share);
      if (worn) return { success: true, value: worn };
      share /= 2;
    }
    return { success: true, value: subject };

    function wear(weight: number): Reader.ISubject | null {
      const base = pose.root ?? Transform.identity();
      let sunk: IAutoMoviePose = {
        ...pose,
        joints: addTurns(pose.joints, joints, weight),
        root: {
          ...base,
          translation: V.add(base.translation, V.scale(pelvis, weight)),
        },
      };
      let posed: IAutoMovieResolvedBones = rig.resolve!(sunk);
      const drop: number = Math.max(
        0,
        ...held.flatMap(({ limb, bones: chain }) => limb.endsWith("Leg") ? [lack(chain, posed)] : []),
      );
      if (drop > 0) {
        sunk =
          { ...sunk, root: { ...sunk.root!, translation: V.add(sunk.root!.translation, { x: 0, y: -drop, z: 0 }) } };
        posed = rig.resolve!(sunk);
      }
      let observed: readonly Reader.ILimb[] = subject.limbs;
      for (const { limb, bones: [, middle, end] } of held) {
        const at = place(Rigid.bone(bones![Index[end]]!));
        const own: Reader.ILimb | undefined = subject.limbs.find(
          (item) => item.limb === limb,
        );
        const fitted = fit(rig, limb)?.(
          root,
          sunk,
          posed,
          {
            point: at.position,
            rotation: at.rotation,
            bend: place(Rigid.bone(bones![Index[middle]]!)).position,
          },
          own?.action ?? "layers",
        );
        if (!fitted) continue;
        if (!fitted.success) return null;
        sunk = fitted.value.pose;
        posed = fitted.value.bones;
        // The goal stays the one of the action. Only the joints that reach it have changed.
        if (own)
          observed =
            observed.map((item) => item === own ? { ...own, limits: fitted.value.observation.limits } : item);
      }
      return {
        ...subject,
        bones: posed,
        limbs: [...observed],
        motion: { pose: sunk, expression: subject.motion?.expression ?? null },
      };
    }

    /** How far the hip has to come down until the straight leg reaches its foot, metres. */
    function lack(
      [upper, lower, end]: readonly [Bone, Bone, Bone],
      posed: IAutoMovieResolvedBones,
    ): number {
      const hip: IAutoMovieVector3 = posed[Index[upper]]!.worldPosition;
      const foot: IAutoMovieVector3 = bones![Index[end]]!.worldPosition;
      const knee: IAutoMovieVector3 = bones![Index[lower]]!.worldPosition;
      const length: number = V.distance(bones![Index[upper]]!.worldPosition, knee) +
        V.distance(knee, foot);
      const across: number = Math.hypot(hip.x - foot.x, hip.z - foot.z);
      return across < length
        ? hip.y - foot.y - Math.sqrt(length * length - across * across)
        : 0;
    }
  };
}

export namespace wearLayers {
  export interface IProps {
    readonly rig: IRig;

    /** The sum of the layers. */
    readonly added: prepareAdditions.IOutput;

    /** The performer's own contacts. */
    readonly contacts: readonly Pick<Reader.IContact, "part" | "start" | "end">[];

    /** What the actions make of the body. */
    readonly under?: ApplyGoals;

    /** The end of the film, whose pose is its left limit. */
    readonly terminal: number;
    readonly fit: typeof prepareLimbFit;
  }
}

/** Halvings of a sum that the limbs cannot follow whole. */
const HALVINGS: number = 6;
