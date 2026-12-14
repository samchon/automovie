import {
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendUnmadeBoundProps } from "./IHumanBendUnmadeBoundProps";
import type { IReserve } from "./IReserve";
import type { IWrist } from "./IWrist";
import { reserveUnmadeBoundRange } from "./reserveUnmadeBoundRange";

/**
 * The hand's basis where the swing identity reads it: proximal twist along the
 * forearm's axis; null otherwise.
 */
export function readUnmadeBoundWrist(
  props: IHumanBendUnmadeBoundProps,
  unit: IAutoMovieVector3,
): IWrist | null {
  if (props.handAxes === undefined || props.handRange === null) return null;
  const basis: IAutoMovieJointAxes =
    AutoMovieCoreKinematics.normalizeJointAxes(
      props.handAxes,
      "AutoMovieMotionHumanBendUnmadeBound axes",
    );
  if (basis.rotationOrder === "flexion-abduction-twist") return null;
  if (basis.twistPlacement === "distal") return null;
  if (
    AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.cross(basis.twist, unit),
    ) > 1e-12
  )
    return null;
  const handed: number =
    AutoMovieCoreVector3.dot(
      basis.twist,
      AutoMovieCoreVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const flexionReserve: IReserve | null = reserveUnmadeBoundRange(
    props.handRange.flexion,
  );
  const abductionReserve: IReserve | null = reserveUnmadeBoundRange(
    props.handRange.abduction,
  );
  if (flexionReserve === null && abductionReserve === null) return null;
  return {
    flexion: basis.flexion,
    abduction: basis.abduction,
    sigma: handed * AutoMovieCoreVector3.dot(basis.twist, unit) > 0 ? 1 : -1,
    frame: props.handFrame,
    flexionReserve,
    abductionReserve,
  };
}
