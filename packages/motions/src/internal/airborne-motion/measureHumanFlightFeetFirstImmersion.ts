import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { UP } from "../reference-frames/UP";
import { feetFirstImmersionUnreachable } from "./feetFirstImmersionUnreachable";
import { prepareFeetFirstImmersionPath } from "./prepareFeetFirstImmersionPath";
import { prepareHumanFlightFeetFirstWaterEntry } from "./prepareHumanFlightFeetFirstWaterEntry";

/** Bind the marker measurement to one constant-gravity path on the action clock. */
export function measureHumanFlightFeetFirstImmersion(
  context: IAutoMovieMotionHumanActionContext,
  props: Parameters<typeof prepareHumanFlightFeetFirstWaterEntry>[1],
  resolveSupportHeight: () => number,
): ReturnType<typeof prepareHumanFlightFeetFirstWaterEntry> {
  const { support } = props;
  const frame: IAutoMovieRigidTransform | undefined =
    support.kind === "ground" ? support.frame : undefined;
  if (frame !== undefined) {
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      UP,
    );
    if (normal.y < Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180))
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "support",
        value: normal.y,
        reason: "a feet-first flight requires a level launch surface",
        fix: "use an upward-facing horizontal bearing frame",
      });
  }
  const measured: ReturnType<typeof prepareHumanFlightFeetFirstWaterEntry> =
    prepareHumanFlightFeetFirstWaterEntry(
      context,
      props,
      frame?.position.y ?? resolveSupportHeight(),
      prepareFeetFirstImmersionPath,
    );
  const gap: number = measured.entry.point.y - props.water.height;
  if (Math.abs(gap) > AutoMovieEngineFilmTolerance.REFINEMENT)
    throw feetFirstImmersionUnreachable(gap);
  return measured;
}
