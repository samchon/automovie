import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieQuaternion,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";

/** Place the trunk and neck before the stride solver refits the planted feet. */
export function prepareStrideLoad(
  source: Extract<IEntityClock["source"], { type: "legged" }>,
  clock: IStrideClock,
  rig: IAutoMovieEntity.IPrepared,
  rest: IAutoMovieEntity.IPosed,
  withers: number,
  dimensions: NonNullable<IEntityClock.IInputs["dimensions"]>,
): ((t: number, pose: Pose) => Pose) | null {
  const { lameness, pull, table } = source;
  if (!lameness && !pull) return (_t, pose) => pose;
  const feet = clock.strides[0]!.footfalls;
  const side = lameness?.limb.startsWith("right") ? "right" : "left";
  function station(pair: string) {
    const i = table.limbs.findIndex(
      (row) => row.pair === pair && row.side === side,
    );
    const foot = feet[i];
    if (!foot) return null;
    const effector = rig.entity.effectors.find(
      (row) => row.id === foot.effector,
    );
    const frame = effector && rest.links[effector.chain[0]!];
    return frame &&
      { z: frame.position.z, phase: foot.touchdown + foot.duty / 2 };
  }
  const fore = station("fore");
  const hind = station("hind");
  if (!fore || !hind || !(fore.z > hind.z)) return null;
  const span: number = fore.z - hind.z;
  const neck: string = source.neck ?? "neck";
  const pivot = rest.links[neck]?.position;
  const poll = rest.links.head?.position;
  const axes = new Map<string, (degrees: number) => IAutoMovieQuaternion>();
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  for (const link of [...(pull?.links ?? []), ...(lameness ? [neck] : [])]) {
    const joint = rig.entity.rig.bones.find((row) => row.bone === link)?.joint;
    if (joint?.type !== "spherical" || joint.locked?.includes("flexion"))
      return null;
    const axis = Q.rotateVector(Q.inverse(rest.links[link]!.rotation), {
      x: 1,
      y: 0,
      z: 0,
    });
    axes.set(link, Q.prepareAxisAngle(axis));
  }
  if (lameness && (!pivot || !poll || !(poll.z > pivot.z) ||
      !(lameness.head >= 0 && lameness.pelvis >= 0) ||
      ![lameness.head, lameness.pelvis, lameness.withers].every(Number.isFinite) ||
      Math.abs((1 - lameness.withers) * lameness.pelvis) > span)) return null;
  const start: number = pull?.start ?? clock.start;
  const end: number = pull?.end ?? clock.end;
  let advance: number = 0;
  let lower: number = 0;
  if (pull) {
    const { bearing, force, rise, links } = pull;
    const site = rest.sites[pull.site]?.position;
    const weight: number = (dimensions.mass ?? 0) * Gravity.STANDARD;
    if (!site || !(weight > 0 && Number.isFinite(weight) && force > 0 && rise >= 0 && rise < 90 &&
        Number.isFinite(start) && Number.isFinite(end) && start < end) ||
        !links.length || new Set(links).size !== links.length || bearing.length < 2 ||
        bearing[0]!.pull !== 0 || bearing.some((row, i) => !(row.fore >= 0 && row.fore <= 1 &&
          Number.isFinite(row.pull) && (!i || row.pull > bearing[i - 1]!.pull)))) return null;
    // Interpolate the observed fore share only inside the supplied cohort
    // (Ortiz-Laurel and Cowell 2007, PM 07 001, section 5 for equine draw).
    const ratio: number = force / weight;
    const i: number = bearing.findIndex((row) => row.pull >= ratio);
    if (i <= 0) return null;
    const a = bearing[i - 1]!;
    const b = bearing[i]!;
    const share: number = a.fore +
      (b.fore -
      a.fore) * (ratio -
      a.pull) / (b.pull -
      a.pull);
    const down: number = ratio * Math.sin(rise * Q.DEG2RAD);
    const back: number = ratio * Math.cos(rise * Q.DEG2RAD);
    // Sum pitch moments about the hind support, divided by body weight.
    // Translating the body advances both the weight and the collar's
    // downward component. The horizontal trace force acts at collar height.
    advance = ((share * (1 + down) - bearing[0]!.fore) * span +
      back * site.y - down * (site.z - hind.z)) / (1 + down);
    if (!Number.isFinite(advance)) return null;
    // Carry the slope from planted feet to withers through the named chain.
    lower = Math.atan2(advance, withers) * Rotation.RAD2DEG / links.length;
  }
  const base = { x: 0, y: withers, z: hind.z };
  const arm = lameness && V.subtract(poll!, pivot!);
  const neckLength: number = arm ? Math.hypot(arm.y, arm.z) : 0;
  const elevation: number = arm ? Math.atan2(arm.y, arm.z) : 0;
  const shoulderOffset = lameness && V.subtract(pivot!, base);
  return (t: number, pose: Pose): Pose => {
    const loaded: boolean = !!pull && t >= start && t <= end;
    if (!loaded && !lameness) return pose;
    const links: Partial<Record<string, IAutoMovieQuaternion>> = {
      ...pose.links,
    };
    function turn(id: string, angle: number): void {
      links[id] = Q.multiply(axes.get(id)!(angle), links[id] ?? Q.identity());
    }
    if (loaded && pull) for (const link of pull.links) turn(link, lower);
    let pitchDegrees: number = 0;
    let pelvis: number = 0;
    if (lameness) {
      // A stride harmonic has opposite extrema half a cycle apart. Put
      // its high point at midstance on the spared side. The amplitudes
      // encode differences between the two minima (Rhodin et al. 2018).
      const phase: number = (t - clock.start) / clock.period;
      pelvis =
        lameness.pelvis * Math.cos(2 * Math.PI * (phase - hind.phase)) / 2;
      const shoulder: number = pelvis * lameness.withers;
      pitchDegrees = Math.asin((pelvis - shoulder) / span) * Rotation.RAD2DEG;
      const head: number = lameness.head * Math.cos(2 * Math.PI * (phase - fore.phase)) /
        2;
      const origin = Q.rotateVector(pitch(pitchDegrees), shoulderOffset!);
      const height: number = poll!.y + head - (base.y + pelvis + origin.y);
      const sine: number = height / neckLength;
      if (!(Math.abs(sine) <=
        1))
        throw new RangeError("The head excursion exceeds the neck reach.");
      turn(
        neck,
        (elevation - Math.asin(sine)) * Rotation.RAD2DEG - pitchDegrees,
      );
    }
    const rotation = pitch(pitchDegrees);
    const shift = V.subtract(base, Q.rotateVector(rotation, base));
    const offset = {
      x: 0,
      y: shift.y + pelvis,
      z: shift.z + (loaded ? advance : 0),
    };
    return {
      ...pose,
      links,
      root: {
        rotation: Q.multiply(pose.root.rotation, rotation),
        position: V.add(
          pose.root.position,
          Q.rotateVector(pose.root.rotation, offset),
        ),
      },
    };
  };
}
