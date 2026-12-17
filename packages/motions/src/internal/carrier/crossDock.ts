import type {
  IAutoMovieMotionFrameTargetKept,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSupportTransfer,
} from "@automovie/interface";

import { CARRIER_BOARDING } from "./CARRIER_BOARDING";
import { DOCK_CUTS } from "./DOCK_CUTS";

/**
 * Cross to a docked surface in two steps and keep the entered stance on it.
 *
 * The shares of the duration are authored.
 */
export function crossDock(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer>,
): ReturnType<typeof CARRIER_BOARDING> {
  const {
    to,
    landing = { x: 0, z: 0 },
    lead,
    duration,
  }: IAutoMovieMotionHumanSupportTransfer = context.params;
  function until(share: number): IAutoMovieMotionHumanPhases.Length {
    return { type: "at", time: share * duration };
  }
  function land(
    sole: "soleLeft" | "soleRight",
  ): IAutoMovieMotionFrameTargetKept {
    return {
      type: "kept",
      of: { type: "site", site: sole },
      from: { type: "root" },
      to: {
        type: "offset",
        of: { type: "site", entity: to.prop, site: to.surface },
        transform: {
          position: { x: landing.x, y: 0, z: landing.z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      axes: "world",
    };
  }
  return CARRIER_BOARDING(context, {
    timing: {
      phases: [
        { name: "shift", length: until(0.18), event: false },
        { name: "leadToeOff", length: until(0.44) },
        { name: "leadContact", length: until(0.55) },
        { name: "trailToeOff", length: until(0.82) },
        { name: "trailContact", length: until(1) },
      ],
    },
    operands: [
      {
        type: "board",
        props: {
          onto: { left: land("soleLeft"), right: land("soleRight") },
          lead,
          start: "leadToeOff",
          time: "leadContact",
          leave: "trailToeOff",
          end: "trailContact",
        },
      },
    ],
    decisive: "trailContact",
    interrupts: DOCK_CUTS,
  });
}
