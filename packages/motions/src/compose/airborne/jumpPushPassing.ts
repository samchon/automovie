import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

export namespace jumpPushPassing {
  /*
   * A jump push's reaching-foot pass (`jumpPush`): the bump that opens the
   * reaching foot's lateral gap to the take-off shank where it passes along the
   * heading, read from the push's body, heading, reaching foot and take-off
   * foot.
   * Parameter scope: What the push builds the pass from.
   * Returns: The bump's reader, at the reaching ankle's end and a ratio of its
   * path.
   */
  export function prepareJumpPushPassing(
    scope: IJumpPushPassingScope,
  ): JumpPushPassingPassing {
    const { body, heading, reaching, support, from }: IJumpPushPassingScope =
      scope;
    // The reaching foot passes the take-off shank on its own side: along the
    // heading its gap to the take-off ankle is linear in the path's ratio, so
    // it passes at s* = g0 / (g0 − g1); a lateral gap there under two shank
    // radii (the passing clearance a line walk keeps) is opened by a bump that
    // is the shortfall at s* and zero at both ends, s(1 − s) / (s*(1 − s*)).
    const forward: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: heading,
    })({ x: 0, y: 0, z: 1 });
    const aside: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross({ x: 0, y: 1, z: 0 }, forward),
      ),
      reaching === "left" ? 1 : -1,
    );
    const clearance: number = 2 * body.measure.shankRadius;
    const ankle: IAutoMovieVector3 = support.ankle;
    const g0: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(from, ankle),
      forward,
    );
    return (into: IAutoMovieVector3, ratio: number): IAutoMovieVector3 => {
      const g1: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(into, ankle),
        forward,
      );
      // A pass is a sign change of two real gaps (`PASS_GAP`), strictly
      // inside the path.
      if (g0 * g1 >= 0 || Math.min(Math.abs(g0), Math.abs(g1)) <= PASS_GAP)
        return { x: 0, y: 0, z: 0 };
      const passed: number = g0 / (g0 - g1);
      const gap: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.prepareLerp(from, into)(passed),
          ankle,
        ),
        aside,
      );
      const bump: number = Math.max(0, clearance - gap);
      // Held at the full bump from the pass to its mirror ratio, so a pass
      // near either end does not swell the bump past it in between.
      return AutoMovieEngineVector3.scale(
        aside,
        bump * Math.min(1, (ratio * (1 - ratio)) / (passed * (1 - passed))),
      );
    };
  }

  /*
   * What a jump push's pass reads and what it is.
   */

  /*
   * What a jump push builds its pass from.
   */
  export interface IJumpPushPassingScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The jump's heading, degrees.
     */
    heading: number;

    /*
     * The foot that leaves at once.
     */
    reaching: AutoMovieHumanSide;

    /*
     * The take-off foot as entered.
     */
    support: IAutoMovieMotionHumanFoot.IPlacement;

    /*
     * The reaching ankle's start, world metres.
     */
    from: IAutoMovieVector3;
  }

  /*
   * The bump that opens the pass at a ratio of the reaching foot's path.
   * Parameter into: The reaching ankle's end, world metres.
   * Parameter ratio: The path's ratio.
   * Returns: The bump, world metres.
   */
  export type JumpPushPassingPassing = (
    into: IAutoMovieVector3,
    ratio: number,
  ) => IAutoMovieVector3;

  /*
   * The least forward gap that reads as one foot ahead of the other, metres: a
   * nanometre, the walk's root-solve width (`walkReach`), under which the gap is
   * a rounding of side by side.
   */
  const PASS_GAP: number = 1e-9;
}
