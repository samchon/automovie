import type { AutoMovieEngineMotionVehicle } from "../../motion/AutoMovieEngineMotionVehicle";
import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";

/**
 * Reads the belt speeds that carry a tracked vehicle round a curve or turn it
 * in place.
 */
export function vehiclePrepareTracked(
  props: Pick<AutoMovieEngineMotionVehicle.ITracked, "track" | "slip">,
): (path: Omit<AutoMovieEngineMotionVehicle.ITracked, "track" | "slip">) => AutoMovieEngineMotionVehicle.IBelts {
  const { track } = props;
  const scale: number = 1 / (1 - (props.slip ?? 0));
  return ({
    speed,
    curvature,
    yaw,
  }: Omit<AutoMovieEngineMotionVehicle.ITracked, "track" | "slip">): AutoMovieEngineMotionVehicle.IBelts => {
    const turning: number =
      speed === 0 ? (yaw ?? 0) * DEGREE : speed * curvature;
    const half: number = (turning * track) / 2;
    return { left: (speed - half) * scale, right: (speed + half) * scale };
  };
}
