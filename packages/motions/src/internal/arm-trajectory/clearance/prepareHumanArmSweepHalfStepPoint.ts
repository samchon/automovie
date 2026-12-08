import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";

/**
 * Prepare a probe's world place in an arm placed at a frame.
 *
 * Where the collider probes are placed it is the probe's placed place, and
 * otherwise its segment carries it.
 *
 * @param frame The frame.
 * @returns The reader of the place, world metres, at the arm placed there
 *   and the probe.
 */
export function prepareHumanArmSweepHalfStepPoint(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  probe: number,
) => IAutoMovieVector3 {
  const { surface }: IAutoMovieMotionHumanArmGeometry.IFrame = frame;
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    probe: number,
  ): IAutoMovieVector3 => {
    const known: readonly [IAutoMovieVector3, number] | undefined =
      placed.probes[probe];
    if (known !== undefined) return known[0];
    const { point, owner }: IAutoMovieMotionHumanArmGeometry.IFrameProbe =
      surface[probe - HUMAN_ARM_SURFACE_PROBE]!;
    return AutoMovieEngineVector3.add(
      owner === "upper"
        ? placed.shoulder
        : owner === "lower"
          ? placed.elbow
          : placed.wrist,
      AutoMovieEngineQuaternion.rotateVector(
        owner === "upper"
          ? placed.upper
          : owner === "lower"
            ? placed.lower
            : placed.hand,
        point,
      ),
    );
  };
}
