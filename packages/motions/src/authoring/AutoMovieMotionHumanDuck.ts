import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import { HumanDuck } from "../posture/internal/HumanDuck";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";

/**
 * Lowers the head under an overhead edge (a lintel, a car's roof rail, a low
 * branch): the spine, the neck and the head bow first, and the hips drop into
 * the knees only when the full bow is not enough.
 *
 * Use it for a body that passes under something it would otherwise strike
 * with the head: walking through a low doorway, getting into or out of a car,
 * ducking a branch. It moves only the trunk, the head and, for a drop, the
 * hips and the legs; the law moves the root under the edge (a walk, a step, a
 * seat) as it would anyway. For a deliberate crouch with no edge to clear, use
 * `AutoMovieMotionHumanTrunk.crouch`; for a bow from the hips as a gesture,
 * `AutoMovieMotionHumanTrunk.bow`.
 *
 * The duck is the least that keeps every collider of the head a margin below
 * the edge's plane (the plane through the edge's point square to its normal):
 * each bowing joint (`BOW`) takes one share of the flexion its range leaves,
 * the least share that clears found by bisection; where the full bow does not
 * clear, the hips drop by the rest, a drop lowering the head one for one, with
 * the feet planted where the posture puts them. Skill and seed change nothing.
 */
export namespace AutoMovieMotionHumanDuck {
  /** The joints a duck bows, lumbar to the head: spine, chest, upper chest, neck, head. */
  export const BOW: readonly AutoMovieHumanoidBone[] = HumanDuck.BOW;

  /**
   * Bows a posture: each joint of `BOW` flexed by a share of the flexion its
   * range leaves.
   *
   * Use it to read or draw a bow of a stated depth; `depth` finds the share an
   * edge needs. A share of 0 returns the posture's own angles, 1 takes every
   * bowing joint to the end of its flexion range (the default humanoid
   * ranges); abduction and twist are kept. Pure. Refusals: none. Skill and
   * seed change nothing.
   *
   * Source: the joints' flexion ranges; no study fixes each joint's share of
   * a bow, so each takes the same share of what its range leaves.
   *
   * @param posture The posture.
   * @param share The share of each joint's remaining flexion, 0 to 1.
   * @returns The bowed posture.
   */
  export function bowed(
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture {
    return HumanDuck.bowed(posture, share);
  }

  /**
   * Finds how much one posture must duck under an edge: the bow's share and
   * the hips' drop.
   *
   * Use it to size a duck before planning one (a phase's length, a check that
   * an edge is passable); `under` applies it over a window.
   *
   * Inputs: `posture`, the posture at the instant under the edge; `edge`, the
   * edge's world frame, its origin on the underside, its +Y pointing down out
   * of it (toward the head) and its +X along the edge; `margin`, the gap kept
   * between the head and the underside's plane, metres (pass the defaults key
   * `duck.margin` for the usual gap).
   *
   * Result: `share` 0 and `drop` 0 when the head already clears; the least
   * `share` that clears (to the share that moves the head 1 mm) with `drop`
   * 0 when the bow alone clears; else `share` 1 and the `drop` in metres the
   * hips must sink. Pure. Skill and seed change nothing.
   *
   * Source: the least bow by bisection on the crown's height below the edge's
   * plane; the drop in closed form, since a drop lowers the crown one for one.
   *
   * @param body The body.
   * @param props The posture, the edge and the margin.
   * @returns The duck.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `edge` where the full
   *   bow and the deepest crouch the legs allow with the heels flat leave the
   *   head above the margin, `feasible` the edge heights that pass: raise the
   *   edge to that height, or route the body beside it.
   */
  export function depth(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanDuck.IDepth,
  ): IAutoMovieMotionHumanDuck.IDuck {
    return HumanDuck.depth(body, props);
  }

  /**
   * Ducks under an edge over a window, the head going down before the edge
   * arrives and coming up after it has passed.
   *
   * Inputs:
   *
   * - `edge`: the edge's frame target, read at every second (a car that rolls
   *   carries its rail): its origin on the underside, its +Y pointing down from
   *   it, its +X along the edge.
   * - `from` and `to`: the instants the root starts under the edge and is
   *   clear on the far side.
   * - `margin`: the gap kept below the edge, metres; the defaults key
   *   `duck.margin` when absent.
   * - `lead`: seconds the duck grows before `from` and fades after `to`; the
   *   defaults key `duck.lead` when absent. The ramps stay inside the action.
   *
   * At every second the duck the posture so far needs under the edge
   * (`depth`) is solved and applied: the bow on the trunk and the head, and a
   * drop by a crouch with the feet planted where that second's posture puts
   * them, so it follows a root that travels.
   *
   * Result: one `clear`-stage modifier named `duck.under` on the trunk, the
   * head, the root and both legs, its influence the window widened by `lead`
   * with `lead`-long minimum-jerk ramps; no primitive, event or slot claim;
   * the defaults it read (`duck.margin`, `duck.lead`).
   *
   * @param context The occurrence's context.
   * @param props The phases, the edge, the window, the margin and the lead.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} As `depth` refuses an edge too low
   *   at a sampled second, and as `AutoMovieMotionHumanFrame.at` refuses the
   *   edge's target.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function under<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDuck.IUnder<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const margin: number =
      props.margin ?? read(context, "duck.margin", uses);
    const lead: number = props.lead ?? read(context, "duck.lead", uses);
    const opens: number = Math.max(0, props.phases.at(props.from) - lead);
    const closes: number = Math.min(
      props.phases.duration,
      props.phases.at(props.to) + lead,
    );
    const ramp: number = Math.min(lead, (closes - opens) / 2);
    const influence: IAutoMovieMotionInfluence = {
      from: opens,
      to: closes,
      rise: ramp,
      fall: ramp,
      peak: 1,
    };
    const modifier: IAutoMovieMotionHumanModifier = {
      name: "duck.under",
      stage: "clear",
      channels: ["trunk", "head", "root", "leftLeg", "rightLeg"],
      influence,
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const edge: IAutoMovieMotionHumanDuck.IEdge =
          AutoMovieMotionHumanFrame.at(context, {
            target: props.edge,
            seconds: write.seconds,
            before: write.before,
          });
        const duck: IAutoMovieMotionHumanDuck.IDuck = HumanDuck.depth(
          context.body,
          { posture: write.posture, edge, margin },
        );
        return HumanDuck.ducked(context.body, write.posture, duck);
      },
    };
    return AutoMovieMotionHumanAuthoring.part({
      modifiers: [modifier],
      defaults: uses,
    });
  }
}

function read(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  // Both keys read here hold a number; only the recourse ladder holds a list.
  return typeof valued.value === "number" ? valued.value : 0;
}
