import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieAngleRange,
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { digitChains } from "./digitChains";

/**
 * The thumb of a flat palm: carried back at its base as far as brings all of it
 * level with the palm, and otherwise straight.
 *
 * Every point of the thumb rises above the palm as `A + B cos t + C sin t` of
 * the turn `t` of the base. Its readings at 0 and a quarter turn to either side
 * give the three terms, so the turn at which it is level follows directly. Where
 * the base cannot turn that far, the thumb goes as far as it can.
 *
 * @returns Undefined for a rig without a posed palm.
 */
export function openPalmThumb(
  rig: IRig,
  side: AutoMovieHumanSide,
): readonly IAutoMovieJointPose[] | undefined {
  const { resolve, skeleton } = rig;
  const palm = rig.sites.get(side === "left" ? "palmLeft" : "palmRight");
  if (!resolve || !skeleton || !palm) return undefined;
  const chain: readonly Bone[] = digitChains(side).thumb;
  const [base, middle, last] = chain;
  const straight = (flexion: number): IAutoMovieJointPose[] => chain.map((bone) =>
    ({ bone, flexion: bone === base ? flexion : 0, abduction: 0, twist: 0 }));
  const solids: { bone: Bone; point: IAutoMovieVector3; radius: number }[] =
    ((rig.geometry ?? rig.segments ?? rig.profile)?.segments ?? []).flatMap(({ bone, shapes }) => {
      const link: Bone | undefined = chain.find((name) => name === bone);
      return link === undefined ? [] : shapes.flatMap((shape) => {
        const { points, radius } = Physics.modelSolidCore(shape);
        return points.map((point) => ({ bone: link, point, radius }));
      });
    });
  if (!solids.length) for (const bone of [middle!, last!])
    solids.push({ bone, point: { x: 0, y: 0, z: 0 }, radius: 0 });
  /** Metres that each point of the thumb rises above the palm at a turn of its base. */
  function rises(flexion: number): readonly number[] {
    const bones = resolve!({ skeleton: skeleton!.id, root: null, joints: straight(flexion) });
    const hand = bones[Index[palm!.bone]];
    if (!hand) return [];
    const level = Rigid.prepareLocalPoint(Rigid.prepareCompose(Rigid.bone(hand))(palm!.frame));
    return solids.flatMap(({ bone, point, radius }) => {
      const posed = bones[Index[bone]];
      return posed ? [level(Rigid.preparePoint(Rigid.bone(posed))(point)).y + radius] : [];
    });
  }
  const rest: readonly number[] = rises(0);
  const above: readonly number[] = rises(90), below: readonly number[] = rises(-90);
  const range: IAutoMovieAngleRange | null | undefined = Rom.readJointRomConstraint(base!,
    skeleton.bones.find(({ bone }) => bone === base)?.constraint ?? null)?.flexion;
  const least: number = range?.min ?? 0;
  const turn: number = rest.reduce((lowest, rise, i) => {
    if (rise <= 0) return lowest;
    const middleRise: number = (above[i]! + below[i]!) / 2;
    const across: number = (above[i]! - below[i]!) / 2;
    const along: number = rise - middleRise;
    const swing: number = Math.hypot(along, across);
    if (Math.abs(middleRise) >= swing) return least;
    const top: number = Math.atan2(across, along) / Q.DEG2RAD;
    const half: number = Math.acos(-middleRise / swing) / Q.DEG2RAD;
    const levels: number[] = [top - half, top + half].map((angle) => angle - 360 * Math.ceil(angle / 360));
    return Math.min(lowest, Math.max(...levels));
  }, 0);
  return straight(Math.max(least, turn));
}
