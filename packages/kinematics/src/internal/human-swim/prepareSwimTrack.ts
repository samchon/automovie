import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding, IAutoMovieResult, IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

/**
 * Veloren e9bd5eb voxygen/anim/src/character/swim.rs:50-71,161-189.
 * Transfer the shoulder oscillation and opposed ankle travel onto the
 * measured chains. Project fore-aft ankle excursion onto the hip circle.
 */
export function prepareSwimTrack(
  { row }: IHumanAction, { props }: Extract<IHumanAction.Part, { type: "swim" }>,
  rig: IRig, entry: Frame, times: ReadonlyMap<string, number>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { rhythm, cycles } = props;
  const fail = (reason: string) => motionFailure("motion.swim", "reference", row.action,
    "an upright measured swimmer and ordered stroke events", reason);
  if (!rhythm || !cycles || !rig.resolve || !rig.skeleton || !rig.stature ||
      entry.rotation.x || entry.rotation.z)
    return fail("The swimmer has no upright articulated reference pose.");
  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  const chest = bones[Index.chest]?.worldPosition;
  if (!chest) return fail("The waterline needs the chest joint.");
  const water = props.water ?? entry.position.y + chest.y;
  const origin = { ...entry.position, y: water - chest.y };
  const { sweep, alternate, kick } = rhythm;
  const reach = rig.stature * kick.excursion;
  const legs: number[] = [];
  for (const side of ["left", "right"] as const) {
    const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
    const ankle = bones[Index[`${side}Foot`]]?.worldPosition;
    if (!hip || !ankle || !bones[Index[`${side}UpperArm`]]) return fail("Missing shoulder, hip or ankle.");
    const length = V.distance(hip, ankle);
    if (!(length > reach)) return fail("The kick exceeds the measured leg length.");
    legs.push(reach / length);
  }
  const knots: number[] = [];
  for (let i = 0; i <= cycles; ++i) {
    const time = times.get(i === cycles ? "relax" : "stroke" + (i + 1));
    if (time === undefined || (i && !(time > knots[i - 1]!))) return fail("The cycle boundaries overlap.");
    knots.push(time);
  }
  if (knots[0] !== times.get(props.start) || knots[cycles] !== times.get(props.end))
    return fail("The stroke events must cover the swim window.");
  return { success: true, value: { contacts: [], footfalls: [], knots, at(time) {
    let low = 0, high = cycles;
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (time < knots[mid]!) high = mid;
      else low = mid;
    }
    const u = (time - knots[low]!) / (knots[high]! - knots[low]!);
    const phase = u <= 0 || u >= 1 ? 0 : 2 * Math.PI * u;
    const wave = (signal: typeof kick | typeof sweep | typeof alternate) =>
      Math.sin(phase * signal.beats + signal.phase);
    const arm = sweep.bias + sweep.amplitude * wave(sweep);
    const split = alternate.amplitude * wave(alternate);
    const beat = wave(kick);
    const zero = { x: 0, y: 0, z: 0 };
    return {
      root: { position: { ...origin }, rotation: { ...entry.rotation } },
      velocity: zero, angularVelocity: { ...zero }, limbs: {},
      joints: (["left", "right"] as const).flatMap((side, i) => {
        const sign = i === 0 ? 1 : -1;
        return [
          { bone: `${side}UpperArm` as const, flexion: (arm + sign * split) / Q.DEG2RAD, abduction: 0, twist: 0 },
          { bone: `${side}UpperLeg` as const, flexion: Math.asin(sign * beat * legs[i]!) / Q.DEG2RAD, abduction: 0, twist: 0 },
        ];
      }),
    };
  } } };
}
