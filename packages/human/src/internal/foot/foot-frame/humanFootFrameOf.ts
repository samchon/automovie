import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * A foot's frame.
 *
 * @param d Dimensions in calibration millimetres, all positive.
 */
export function humanFootFrameOf(
  d: IAutoMovieHumanFootFrame.IDimensions,
): IAutoMovieHumanFootFrame.IFrame {
  const { length, breadth, ankle }: IAutoMovieHumanFootFrame.IDimensions = d;
  if (
    !Number.isFinite(length) || length <= 0 ||
    !Number.isFinite(breadth) || breadth <= 0 ||
    !Number.isFinite(ankle) || ankle <= 0
  )
    throw new Error("A foot needs positive dimensions");
  const yaw: number = d.yaw ?? HUMAN_FOOT_PRIOR_PRIOR.yaw;
  const [heel, inside]: readonly [number, number] =
    d.ankleSite ?? HUMAN_FOOT_PRIOR_PRIOR.ankle;
  if (
    !Number.isFinite(yaw) ||
    !(heel >= 0 &&
    heel <= 1 &&
    inside >= 0 &&
    inside <= 1)
  )
    throw new Error("A foot needs a finite yaw and an ankle inside the plan");
  const c: number = Math.cos(yaw);
  const s: number = Math.sin(yaw);
  const ring: number = HUMAN_FOOT_PRIOR_PRIOR.ring * ankle;
  if (!Number.isFinite(ring))
    throw new Error("Foot ring height must be finite");

  // The plan point of the foot's own coordinates, turned out by the yaw
  // about the ankle's centre.
  function at(a: number, u: number, y: number): AutoMovieVector3Tuple {
    const along: number = (a - heel) * length;
    const across: number = (u - inside) * breadth;
    const x: number = along * c - across * s;
    const z: number = along * s + across * c;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
      throw new Error("Foot coordinates must be finite");
    return [x, y, z];
  }

  return {
    L: length,
    B: breadth,
    H: ankle,
    ring,
    ankleSite: [heel, inside],
    ...(d.toeProfiles === undefined ? {} : { toeProfiles: d.toeProfiles }),
    at,
    lateral: [-s, 0, c],
  };
}
