import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";

/**
 * Hold a stroke attitude on the water, reaching it over the first cycle.
 *
 * A pitch leaves the body's lateral axis level, so the heading is read from
 * that axis and one horizontal stroke can follow another. The pelvis moves
 * between its entered and floating places on the minimum-jerk profile of Flash
 * and Hogan (1985, J. Neurosci. 5:1688) while the body turns about it.
 *
 * @returns The pose at a film second, or `undefined` when the entered body lies
 *   on its side and has no heading.
 */
export function prepareWaterPose(
  props: IWaterPose,
): ((
  second: number,
) => ITravelPose) | undefined {
  const { entry, entered, pelvis, pitch, height, start, settled, joints } = props;
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const lateral: Vector = Q.rotateVector(entry.rotation, { x: 1, y: 0, z: 0 });
  const forward: Vector = V.cross(lateral, { x: 0, y: 1, z: 0 });
  // Past 45 degrees the body lies more on its side than on its front or back.
  if (Math.abs(lateral.y) > Math.SQRT1_2) return undefined;
  const heading: IAutoMovieQuaternion = entry.rotation.x || entry.rotation.z
    ? Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(V.heading(forward))
    : entry.rotation;
  const rotation: IAutoMovieQuaternion = pitch
    ? Q.multiply(heading, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitch))
    : { ...heading };
  if (!entered) return (second) => ({ root: { position: { ...entry.position, y: height }, rotation: { ...rotation } },
    velocity: zero, angularVelocity: { ...zero }, limbs: {}, joints: joints(second) });

  const from: Vector = V.add(
    entry.position,
    Q.rotateVector(entry.rotation, pelvis),
  );
  const arm: Vector = Q.rotateVector(rotation, pelvis);
  const to: Vector = { ...from, y: height + arm.y };
  const travel: Vector = V.subtract(to, from);
  const turn = Q.prepareSlerp(entry.rotation, rotation);
  const relative: IAutoMovieQuaternion = Q.multiply(
    rotation,
    Q.inverse(entry.rotation),
  );
  const axis: Vector = V.scale(
    { x: relative.x, y: relative.y, z: relative.z },
    relative.w < 0 ? -1 : 1,
  );
  const angle: number = Q.angle(entry.rotation, rotation);
  const spin: Vector = V.length(axis) > 0
    ? V.scale(V.normalize(axis), angle)
    : zero;
  const rest = Sampling.prepareMinimumJerk();
  const known: Map<string, IAutoMovieJointPose> = new Map(
    entered.map((joint) => [joint.bone, joint]),
  );
  const span: number = settled - start;
  return (second) => {
    const u: number = (second - start) / span;
    const share: number = rest.share(u), rate: number = rest.rate(u) / span;
    const attitude: IAutoMovieQuaternion = u >= 1
      ? { ...rotation }
      : turn(share);
    const reach: Vector = Q.rotateVector(attitude, pelvis);
    const angularVelocity: Vector = V.scale(spin, rate);
    return {
      root: { position: V.subtract(V.addScaled(from, travel, share), reach), rotation: attitude },
      velocity: V.subtract(V.scale(travel, rate), V.cross(angularVelocity, reach)),
      angularVelocity,
      limbs: {},
      joints: u >= 1 ? joints(second) : joints(second).map((target) => {
        const prior = known.get(target.bone);
        function blend(name: "flexion" | "abduction" | "twist"): number | null {
          const value: number | null = target[name];
          if (value === null) return null;
          const first: number = prior?.[name] ?? AutoMovieHumanoidRestFrame[target.bone]?.[name]?.neutral ?? 0;
          return first + share * (value - first);
        }
        return { bone: target.bone, flexion: blend("flexion"), abduction: blend("abduction"), twist: blend("twist") };
      }),
    };
  };
}

interface IWaterPose {
  /** The placed root the action enters. */
  readonly entry: Frame;

  /** The joints the action enters. A body spawned in the water has none. */
  readonly entered?: readonly IAutoMovieJointPose[];

  /** The pelvis in the root frame. */
  readonly pelvis: Vector;

  /** Trunk pitch from upright, degrees. */
  readonly pitch: number;

  /** World height of the root in the stroke attitude, metres. */
  readonly height: number;

  /** When the first cycle starts and ends, film seconds. */
  readonly start: number;
  readonly settled: number;

  /** The stroke's joints at a film second. */
  joints(second: number): IAutoMovieJointPose[];
}
