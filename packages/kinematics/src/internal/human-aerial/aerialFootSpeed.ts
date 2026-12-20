import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { IAerialClock } from "./IAerialClock";
import type { aerialStance } from "./aerialStance";

type Stance = NonNullable<ReturnType<typeof aerialStance>["value"]>;

// hpp-core bc815168ed src/continuous-validation/solid-solid-collision.cc:215-247,
// tests/test-continuous-validation.cc:134-156. Bound each surface point by
// translation plus spin times its lever about the foot or the fixed ball.
// The maximum derivative of the smoothstep is 3/2, twice that on a half arc.
export function aerialFootSpeed(
  clock: IAerialClock,
  bones: IAutoMovieResolvedBones,
  takeoff: Stance | undefined,
  release: number,
  touch: number,
  lift: number,
  start: number,
  stop: number,
): NonNullable<ISupportTrack["footSpeed"]> {
  // Under gravity the velocity is affine. With vertical quadratic drag it
  // approaches terminal speed monotonically on either side of the apex.
  const transport: number = Math.max(V.length(clock.launch), V.length(clock.impact));
  function limits(side: "left" | "right") {
    const ankle = bones[Index[`${side}Foot`]];
    const toes = bones[Index[`${side}Toes`]];
    if (!ankle) return null;
    const foot = takeoff?.feet.find((item) => item.side === side);
    const toe: number | undefined = toes && V.distance(ankle.worldPosition, toes.worldPosition);
    const turn: number = (foot?.heel ?? 0) * Q.DEG2RAD;
    const lever: number = foot && turn ? V.length(foot.pivot.socket) : 0;
    const pivot: number = turn ? 1.5 * turn / (release - takeoff!.lowest) : 0;
    const shift: Vector | undefined = foot && V.subtract(
      V.subtract(foot.pivot.frame.position, clock.origin),
      V.subtract(foot.flat.frame.position, clock.entry.position),
    );
    const air: number = shift ? (1.5 * V.length(shift) + 3 * lift) / clock.seconds : 0;
    const spin: number = turn ? 1.5 * turn / clock.seconds : 0;
    return { toe, lever, pivot, spin, speed: transport + air };
  }
  const l = limits("left"), r = limits("right");
  return (bone, radius, a, b) => {
    if (!(start <= a && a < b && b <= stop && radius >= 0 && radius <= Number.MAX_VALUE)) return null;
    const limit = bone === "leftFoot" || bone === "leftToes" ? l
      : bone === "rightFoot" || bone === "rightToes" ? r : null;
    if (!limit || (bone.endsWith("Toes") && limit.toe === undefined)) return null;
    const lever: number = radius + (bone.endsWith("Toes") ? limit.toe! : 0);
    const support: number = takeoff && a < release && b > takeoff.lowest
      ? limit.pivot * (lever + limit.lever) : 0;
    const flight: number = a < touch && b > release ? limit.speed + limit.spin * lever : 0;
    const speed: number = Math.max(support, flight);
    return speed <= Number.MAX_VALUE ? speed : null;
  };
}
