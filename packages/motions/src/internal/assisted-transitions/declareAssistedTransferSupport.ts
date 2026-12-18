import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanPartSupport,
} from "@automovie/interface";

import { SEATED_POSTURES } from "../base/SEATED_POSTURES";
import type { AssistedTransferInstant } from "./AssistedTransferInstant";

/**
 * Declare the supports of a body that changes seats through its feet.
 *
 * The left foot steps first, then the right one. The seat bones and both feet
 * take the places before the second seat that they had before the first.
 */
export function declareAssistedTransferSupport(
  props: Pick<IAutoMovieMotionHumanAssistedTransfer, "from" | "to">,
): IAutoMovieMotionHumanPartSupport<AssistedTransferInstant> {
  const from: IAutoMovieMotionFrameTarget = seat(props.from);
  const to: IAutoMovieMotionFrameTarget = seat(props.to);
  return {
    type: "support",
    props: {
      contacts: [
        { effector: { type: "pelvis" }, end: "stand" },
        { effector: { type: "foot", side: "left" }, end: "lead" },
        { effector: { type: "foot", side: "right" }, end: "follow" },
        {
          effector: { type: "foot", side: "left" },
          target: grounded("soleLeft"),
          start: "follow",
        },
        {
          effector: { type: "foot", side: "right" },
          target: grounded("soleRight"),
          start: "sit",
        },
        {
          effector: { type: "pelvis" },
          target: beside("seat"),
          start: "release",
        },
      ],
      keys: [
        { time: "stand", posture: "entered" },
        { time: "lead", posture: { trunk: { pitch: 0 } } },
        { time: "follow", posture: { trunk: { pitch: 0 } }, facing: to },
        { time: "sit", posture: { trunk: { pitch: 0 } }, facing: to },
        { time: "release", posture: SEATED_POSTURES.upright, facing: to },
        { time: "end", posture: SEATED_POSTURES.upright, facing: to },
      ],
      ends: "seated",
    },
  };

  /** The same place on the floor, since the two seats may differ in height. */
  function grounded(
    site: "soleLeft" | "soleRight",
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: beside(site),
      y: { from: { type: "root" } },
    };
  }

  /** Where the second seat has what the first one had at the entry. */
  function beside(
    site: "soleLeft" | "soleRight" | "seat",
  ): IAutoMovieMotionFrameTarget {
    return { type: "kept", of: { type: "site", site }, from, to };
  }
}

/** The station along a seat's front edge. */
function seat(
  ref: IAutoMovieMotionHumanAssistedTransfer.ISeatReference,
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "site", entity: ref.prop, site: ref.point },
    transform: {
      position: { x: ref.along ?? 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
