import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * The fighting stance (`AutoMovieMotionHumanGuard.take`), measured on the
 * body (IBA coaching manual pp. 34 to 39 and the kickboxing and Muay Thai
 * guides):
 *
 * - the stance's length along its line 1.2 shoulder widths (guides 1.0 to
 *   1.3), each foot on its own hip's track;
 * - the body turned 30 degrees from the line, lead shoulder forward, the lead
 *   toe 15 degrees toward that turn and the rear toe 45 degrees out;
 * - the root sunk until both knees flex 32 degrees (the 25 to 45 degree band);
 * - the chin tucked 12 degrees and the head turned back by half the body's
 *   turn from the line, so the eyes stay on the line ("tuck your chin down and
 *   look forward", IABA, A Beginner's Guide);
 * - held, the root bounces a third of its sink twice a second (provisional
 *   readings of coaching footage; missing: a measured bounce height and rate).
 *
 * The feet step in turn, the rear first so the lead foot stays a support (a
 * foot the entry leaves in the air first), each lifted by the clearance; a
 * foot already within 1 cm of its place stays planted.
 */
/*
 * The stance's length along its line, in shoulder widths.
 */
const HUMAN_STANCE_LENGTH: number = 1.2;

const HUMAN_STANCE_LEAD_TOE: number = 15;

const HUMAN_STANCE_REAR_TOE: number = 45;

/*
 * The stance's feet about its middle on the floor: each on its hip's track,
 * the lead half the stance's length ahead along the line and the rear half
 * behind, the lead toe turned toward the body's turn and the rear toe out.
 * Parameter body: The body.
 * Parameter lead: The leading side.
 * Parameter line: The line's heading, degrees.
 * Parameter centre: The stance's middle on the floor, world metres.
 * Returns: Each foot's placement, flat on the floor.
 */
export function humanStanceFeet(
  body: IAutoMovieMotionHumanBody,
  lead: AutoMovieHumanSide,
  line: number,
  centre: IAutoMovieVector3,
): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
  const half: number = HUMAN_STANCE_LENGTH * body.measure.shoulderHalfWidth;
  function place(side: AutoMovieHumanSide): IAutoMovieMotionHumanFoot.IPlacement {
    const leading: boolean = side === lead;
    const outward: number = side === "left" ? 1 : -1;
    return {
      ankle: humanFramePoint(
        { origin: { x: centre.x, y: 0, z: centre.z }, yaw: line },
        { x: outward * body.measure.hipHalfWidth, y: body.measure.ankleHeight, z: leading ? half : -half },
      ),
      rotation: HumanFootRotation(
        line + (leading ? (lead === "left" ? -HUMAN_STANCE_LEAD_TOE : HUMAN_STANCE_LEAD_TOE) : outward * HUMAN_STANCE_REAR_TOE),
        0,
      ),
    };
  }
  return { left: place("left"), right: place("right") };
}
