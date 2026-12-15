import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * A probe and the shape it enters, named for a refusal: the arm segment the
 * probe rides (a digit's own bone for a probe on a digit) with the bone of a
 * collider probe off the digits, and the bone the shape rides, with its
 * collider part, so a law can fix the path at its cause.
 * Parameter c: The context.
 * Returns: The reader of the probe and shape as words from the arm, waypoint,
 * probe and shape indices.
 */
export function prepareNameArmTrajectoryPair(
  c: IHumanArmTrajectoryModelContext,
): (a: number, k: number, probe: number, shape: number) => string {
  const frames: IHumanArmTrajectoryModelContext["frames"] = c.frames;
  return (a: number, k: number, probe: number, shape: number): string => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[a]![k]!;
    const site: IAutoMovieMotionHumanArmGeometry.IFrameProbe | undefined =
      frame.surface[probe - HUMAN_ARM_SURFACE_PROBE];
    const owner: string =
      probe >= HUMAN_ARM_SURFACE_PROBE
        ? (site?.owner ?? "arm")
        : probe < 2
          ? "upper"
          : probe < 6
            ? "lower"
            : "hand";
    // A probe on a digit names the digit's own bone (`rightThumbDistal`).
    const bone: string | undefined = site?.bone;
    // Held corners ride the hand, but their collider follows the body's
    // parts and all external obstacles in prepareHumanArmFrame.
    const segment: string =
      site !== undefined && site.segment >= c.setups[a]!.body.tangle.parts.length
        ? "held object"
        : bone !== undefined && DIGIT.test(bone)
          ? bone
          : owner === "upper"
            ? "upper arm"
            : owner === "lower"
              ? "forearm"
              : owner;
    const target: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
      frame.shapes[shape];
    // A collider probe off a digit names the bone it rides too, so the words
    // tell a palm's probe from an arm's.
    const on: string =
      bone === undefined || bone === segment ? "" : ` (on ${bone})`;
    const source: string = target === undefined
      ? `shape ${shape}`
      : `the ${target.part < c.setups[a]!.body.tangle.parts.length ? "performer's" : "external"} obstacle ${target.bone} (shape ${shape}, collider part ${target.part})`;
    return `the ${segment}'s probe ${probe}${on} inside ${source}`;
  };
}

/**
 * The digits' part of a bone name.
 */
const DIGIT: RegExp = /(Thumb|Index|Middle|Ring|Little)/;
