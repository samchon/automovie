import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanFramePoint } from "../../posture/internal/HumanFrame";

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
export const HUMAN_STANCE_LENGTH: number = 1.2;

/*
 * The body's turn from the line, the lead toe's and the rear toe's turns,
 * the knees' flexion and the chin's tuck, degrees.
 */
export const HUMAN_STANCE_TURN: number = 30;
export const HUMAN_STANCE_LEAD_TOE: number = 15;
export const HUMAN_STANCE_REAR_TOE: number = 45;
export const HUMAN_STANCE_KNEE: number = 32;
export const HUMAN_STANCE_TUCK: number = 12;

/*
 * The bounce: its height as a share of the sink, and its rate, per second.
 */
export const HUMAN_STANCE_BOUNCE: number = 1 / 3;
export const HUMAN_STANCE_RATE: number = 2;

/*
 * How near its place a foot may stand and stay planted, metres.
 */
export const HUMAN_STANCE_STAY: number = 0.01;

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

/*
 * The root's height that flexes both knees `KNEE` degrees over the feet:
 * each leg's hip-to-ankle span at that flexion by the law of cosines on the
 * thigh and the shank, its vertical part over the foot's horizontal offset
 * from the hip, and the lower of the two legs.
 * Parameter body: The body.
 * Parameter root: The root's floor position, world metres.
 * Parameter yaw: The body's heading, degrees.
 * Parameter ankles: The ankles, world metres.
 * Returns: The root's height, metres.
 */
export function humanStanceSink(
  body: IAutoMovieMotionHumanBody,
  root: IAutoMovieVector3,
  yaw: number,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
): number {
  const t: number = body.measure.thigh;
  const k: number = body.measure.shank;
  const span: number = Math.sqrt(t * t + k * k + 2 * t * k * Math.cos((HUMAN_STANCE_KNEE * Math.PI) / 180));
  let lowest: number = Number.POSITIVE_INFINITY;
  for (const side of ["left", "right"] as const) {
    const hip: IAutoMovieVector3 = humanFramePoint(
      { origin: { x: root.x, y: 0, z: root.z }, yaw },
      body.rest.get(`${side}UpperLeg`)!,
    );
    const dx: number = hip.x - ankles[side].x;
    const dz: number = hip.z - ankles[side].z;
    const vertical: number = Math.sqrt(Math.max(0, span * span - dx * dx - dz * dz));
    lowest = Math.min(lowest, ankles[side].y + vertical - hip.y);
  }
  return lowest;
}

/*
 * The minimum-jerk progress over a window at a second, held at both ends.
 */
function progress(window: readonly [number, number], seconds: number): number {
  if (!(window[1] > window[0])) return seconds >= window[1] ? 1 : 0;
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, (seconds - window[0]) / (window[1] - window[0]))),
  );
}
