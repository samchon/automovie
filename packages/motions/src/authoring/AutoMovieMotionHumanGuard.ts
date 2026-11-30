import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { motionHumanGuard } from "../compose/internal/motionHumanGuard";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";

/**
 * Holds a fighter's gloves at the guard: both fists at their ear's height, a
 * short distance ahead of the jaw, the rear one outside its ear and the lead
 * one before its own shoulder (the boxing, MMA and Muay Thai guards); a boxing
 * guard carries them nearer, between jaw and ear height.
 *
 * The places are read on the posture beneath at every second, so the gloves
 * ride the root, the trunk's turn and the head as they move (a step, a slip,
 * a punch's turn), and they scale with the body's own face and arms.
 */
export namespace AutoMovieMotionHumanGuard {
  /**
   * Both gloves, or the named ones, at the guard over a window.
   *
   * Use it for every striking act's non-striking hand and for footwork and
   * stances that keep the guard; a striking hand leaves the guard with
   * `AutoMovieMotionHumanReach.strike` or `AutoMovieMotionHumanWeapon.strike`
   * outside the window it holds here.
   *
   * Result: each held arm's channel claimed over `[from, to]`, its goal the
   * glove's guard place on the posture beneath (forward kinematics of that
   * posture without its limb goals): the knuckles at the place, the elbow
   * bending down and forward of the shoulder, the fist continuing the forearm.
   * No event, no defaults.
   *
   * Refusals: `parameter` when the window does not close after it opens (axis
   * `to`), or when `sides` names no arm (axis `sides`).
   *
   * Variation: none; the body's face and arms decide the places.
   *
   * Source: the boxing, MMA and Muay Thai guards of coaching texts, placed so
   * staged punches and kicks between two guards meet the gloves where a real
   * guard is struck (`motionHumanGuard`).
   *
   * @param context The occurrence's context, whose entry feet decide the
   *   default lead.
   * @param props The phases, the window, the lead, the style and the arms.
   * @returns The part: one primitive per held arm.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   */
  export function hold<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.IHold<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: { kind: "range", minimum: from, maximum: null, unit: "s", open: "minimum" },
        reason: `the guard ends at ${to} s, not after it starts at ${from} s`,
        fix: "end the guard at an instant after the one it starts at",
      });
    const sides: readonly AutoMovieHumanSide[] = props.sides ?? ["left", "right"];
    if (sides.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "sides",
        value: sides,
        reason: "the guard holds no arm",
        fix: "name at least one arm, or hold both by leaving sides out",
      });
    const guard: ReturnType<typeof motionHumanGuard.prepare> =
      motionHumanGuard.prepare(context.body, props.lead ?? lead(context), props.style);
    const primitives: IAutoMovieMotionHumanPrimitive[] = sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => {
        const limb: "leftArm" | "rightArm" = `${side}Arm`;
        return {
          channels: [limb],
          reads: ["root", "trunk", "head"],
          from,
          to,
          write: (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => {
            const goal: IAutoMovieHumanLimbGoal = guard(posture)[limb];
            return { ...posture, limbs: { ...posture.limbs, [limb]: goal } };
          },
        };
      },
    );
    return AutoMovieMotionHumanAuthoring.part({ primitives });
  }
}

/*
 * The entry's leading side: the foot that stands farther along its heading.
 */
function lead(context: IAutoMovieMotionHumanActionContext): AutoMovieHumanSide {
  const r: number = (context.entry.posture.yaw * Math.PI) / 180;
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      context.entry.feet.right.ankle,
      context.entry.feet.left.ankle,
    ),
    { x: Math.sin(r), y: 0, z: Math.cos(r) },
  ) > 0
    ? "right"
    : "left";
}
