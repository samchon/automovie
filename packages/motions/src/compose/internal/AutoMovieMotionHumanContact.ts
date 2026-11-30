import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * The freedom a hand holding an affordance has (`IAutoMovieMotionContactFreedom`),
 * read from the affordance alone, so every law that holds one declares the same
 * freedom for it:
 *
 * - a round section (`symmetry: "round"`) in a power grip: a cylinder about
 *   the wrapped axis, carried into the closed hand's frame, sliding along it
 *   over the part's usable length (its `length` less the hand's breadth, split
 *   evenly about the site) where the affordance declares a length;
 * - a round section in a hook grip: a hook about the same axis, the bar free to
 *   lie diagonally across the hooked fingers by `HOOK_DIAGONAL` either way
 *   about the palm's normal;
 * - a flat surface under the palm (`surface`, `ledge`, `stack-top` with no grip
 *   kind): a slab about the palm's normal;
 * - anything else: the whole frame held.
 */
export namespace AutoMovieMotionHumanContact {
  /*
   * How far a hooked bar may lie off square across the fingers, degrees either
   * way: a sculler's forearm meets the shaft at about 40 to 45 degrees at the
   * catch with the wrist flat and the fingers hooked over the handle (row2k,
   * "The Grip", https://www.row2k.com/features/965/the-grip/; British Rowing,
   * "Get a grip", Rowing & Regatta, June 2011), the handle across the second
   * and third finger joints (Chenausky, "Get a Grip", Serious Sculling, 2008),
   * so the bar crosses the hooked fingers up to 45 degrees off square.
   */
  export const HOOK_DIAGONAL: number = 45;

  /*
   * The freedom of a hand holding an affordance.
   * Parameter props: The hand, the affordance and the closed grip's frame.
   * Returns: The freedom.
   */
  export function freedom(props: IFreedomProps): IAutoMovieMotionContactFreedom {
    const affordance: IAutoMovieAffordance = props.affordance;
    if (
      affordance.symmetry === "round" &&
      (props.grip === "power" || props.grip === "hook")
    ) {
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(props.hand),
          props.axis,
        ),
      );
      const breadth: number | undefined =
        affordance.length === undefined
          ? undefined
          : HumanHand.halfBreadth(props.body, props.side);
      const usable: number =
        affordance.length === undefined || breadth === undefined
          ? 0
          : Math.max(0, affordance.length - 2 * breadth) / 2;
      if (props.grip === "hook")
        return {
          type: "hook",
          axis,
          across: AutoMovieEngineVector3.normalize(
            HumanHand.offset(props.body, props.side, "palm", "relaxed").normal,
          ),
          diagonal: HOOK_DIAGONAL,
        };
      return usable > 0
        ? { type: "cylinder", axis, slide: { back: usable, ahead: usable } }
        : { type: "cylinder", axis };
    }
    if (
      affordance.grip === undefined &&
      (affordance.kind === "surface" ||
        affordance.kind === "ledge" ||
        affordance.kind === "stack-top")
    )
      return {
        type: "slab",
        normal: AutoMovieEngineVector3.normalize(
          HumanHand.offset(props.body, props.side, "palm", "flat").normal,
        ),
      };
    return { type: "fixed" };
  }

  /*
   * What a hand's freedom on an affordance is read from.
   */
  export interface IFreedomProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;
    /*
     * The hand.
     */
    side: AutoMovieHumanSide;
    /*
     * The affordance held.
     */
    affordance: IAutoMovieAffordance;
    /*
     * The grip it is held in.
     */
    grip: AutoMovieGripKind;
    /*
     * The affordance's wrapped axis, world (`IAutoMovieMotionHumanGrasp.
     * ITarget.axis`).
     */
    axis: IAutoMovieVector3;
    /*
     * The closed hand's world rotation.
     */
    hand: IAutoMovieQuaternion;
  }
}
