import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";
import { humanFrameHeading } from "../../reference-frames/humanFrameHeading";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import type { SupportTarget } from "./SupportTarget";

/**
 * Read a frame on the performer's own body as the surface under it.
 *
 * A region's +Y points out of the body, into the surface, so the surface faces
 * the other way. The ground is level and lies at height zero under the named
 * part; a target that states its own height keeps it.
 *
 * @returns The change from the body's frame to the surface's; `undefined` for a
 *   target that names no part of the performer.
 */
export function prepareOwnSupportFrame(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject">,
  target: SupportTarget,
  support: IAutoMovieMotionHumanPreparedContact["support"],
): ((frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform) | undefined {
  let node: SupportTarget = target;
  let raised: boolean = false;
  while ("of" in node && "type" in node.of) {
    raised ||= node.type === "proportional" && node.y !== undefined;
    node = node.of;
  }
  if (
    (node.type !== "site" && node.type !== "link" && node.type !== "segment") ||
    (node.entity !== undefined && node.entity !== context.subject)
  )
    return undefined;
  return (frame) => {
    if (support.kind === "ground")
      return {
        position: raised ? frame.position : { ...frame.position, y: 0 },
        rotation: humanFrameTurn(humanFrameHeading(frame.rotation)),
      };
    return AutoMovieCoreQuaternion.rotateVectorY(frame.rotation, UP) >= 0
      ? frame
      : {
          ...frame,
          rotation: AutoMovieCoreQuaternion.multiply(frame.rotation, OVER),
        };
  };
}

/** Half a turn about the frame's own +Z, which keeps the way it faces. */
const OVER = AutoMovieCoreQuaternion.prepareAxisAngle(FORWARD)(180);
