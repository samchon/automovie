import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Admit the state a performer enters an action in: the base it is on, the feet
 * it stands on, the hands it has free, the props it holds and the performer it
 * acts with.
 *
 * Use it at the head of a template, before its phases, in place of comparing
 * the entry state and writing the refusal. A number is checked by
 * `AutoMovieMotionHumanRefusal.Bound`, a prop by `AutoMovieMotionHumanObject`
 * (`check`, `site`), and a target's distance by
 * `AutoMovieMotionHumanReach.prepareMeasure`.
 *
 * Every check reads the entry alone: it moves nothing, reports no default, and
 * skill and seed do not change it. It follows the preconditions of MoveIt
 * `RobotState` (`getAttachedBody`, `getLinkModel` at
 * 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b): what is held or borne is read from
 * the state, never inferred from distances.
 */
export namespace AutoMovieMotionHumanEntry {
  /**
   * Require a base the act can start from, such as standing for a step or
   * seated for a shift.
   *
   * @param context The occurrence's context.
   * @param kinds The bases the act starts from.
   * @returns The base entered on.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` for any other base
   *   (fix: end the preceding action on one of them).
   */
  export function base(
    context: IAutoMovieMotionHumanActionContext,
    kinds: readonly IAutoMovieMotionHumanBase.Kind[],
  ): IAutoMovieMotionHumanBase {
    const entered: IAutoMovieMotionHumanBase = context.entry.base;
    if (kinds.includes(entered.kind)) return entered;
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: kinds },
      reason: `the act starts ${kinds.join(" or ")}, and the body enters it ${entered.kind}`,
      fix: `end the preceding action ${kinds.join(" or ")}`,
    });
  }

  /**
   * Require the feet the act stands on to bear at the entry.
   *
   * @param context The occurrence's context.
   * @param sides The feet; both when absent.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base`, its value the feet
   *   that do not bear (fix: plant them before the act).
   */
  export function planted(
    context: IAutoMovieMotionHumanActionContext,
    sides: readonly AutoMovieHumanSide[] = ["left", "right"],
  ): void {
    const off: AutoMovieHumanSide[] = sides.filter(
      (side: AutoMovieHumanSide): boolean =>
        side === "left"
          ? !context.entry.feet.left.planted
          : !context.entry.feet.right.planted,
    );
    if (off.length === 0) return;
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: off,
      feasible: {
        kind: "alternatives",
        values: [`${sides.join(" and ")} planted`],
      },
      reason: `the ${off.join(" and ")} foot bears nothing as the act starts`,
      fix: `plant the ${off.join(" and ")} foot before the act`,
    });
  }

  /**
   * Find the contact that bears a body part at the entry: what a foot stands
   * on, a seat rests on or a hand leans on.
   *
   * @param context The occurrence's context.
   * @param part The body part.
   * @returns The contact, or null when the part bears nothing.
   */
  export function support(
    context: IAutoMovieMotionHumanActionContext,
    part: IAutoMovieMotionHumanContactWindow["part"],
  ): IAutoMovieMotionHumanEntryState.ISupport | null {
    return (
      context.entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          contact.part === part,
      ) ?? null
    );
  }

  /**
   * Find the hands that hold a prop at the entry.
   *
   * @param context The occurrence's context.
   * @param prop The prop's subject.
   * @returns The hands, left first; none when it is not held.
   */
  export function holding(
    context: IAutoMovieMotionHumanActionContext,
    prop: string,
  ): readonly AutoMovieHumanSide[] {
    return [
      ...(context.entry.holds.left === prop ? (["left"] as const) : []),
      ...(context.entry.holds.right === prop ? (["right"] as const) : []),
    ];
  }

  /**
   * Require a hand to hold a prop, and give the hand that holds it.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand and the template's input that named them.
   * @returns The holding hand: the one asked for, else the only one, else the
   *   right of two.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `axis`, its value
   *   the prop and its alternatives what the hands hold, when the hand asked
   *   for (either hand when absent) does not hold it (fix: take it up first).
   */
  export function held(
    context: IAutoMovieMotionHumanActionContext,
    props: AutoMovieMotionHumanEntry.IHeld,
  ): AutoMovieHumanSide {
    const left: boolean = context.entry.holds.left === props.prop;
    const right: boolean = context.entry.holds.right === props.prop;
    const side: AutoMovieHumanSide | undefined =
      right && props.side !== "left"
        ? "right"
        : left && props.side !== "right"
          ? "left"
          : undefined;
    if (side !== undefined) return side;
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: props.axis,
      value: props.prop,
      feasible: {
        kind: "alternatives",
        values: Object.values(context.entry.holds),
      },
      reason:
        props.side === undefined
          ? `no hand holds ${props.prop} as the act starts`
          : `the ${props.side} hand does not hold ${props.prop} as the act starts`,
      fix: `take ${props.prop} up in the ${props.side ?? "left or right"} hand before the act`,
    });
  }

  /**
   * Require a hand to be free: holding nothing and bearing no weight.
   *
   * @param context The occurrence's context.
   * @param props The hand and the template's input that chose it.
   * @returns The hand.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `axis`, its value
   *   the prop the hand holds or the contact it bears on (fix: release it, or
   *   use the other hand).
   */
  export function free(
    context: IAutoMovieMotionHumanActionContext,
    props: AutoMovieMotionHumanEntry.IFree,
  ): AutoMovieHumanSide {
    const prop: string | undefined =
      props.side === "left"
        ? context.entry.holds.left
        : context.entry.holds.right;
    const borne: IAutoMovieMotionHumanEntryState.ISupport | null = support(
      context,
      `${props.side}Hand`,
    );
    if (prop === undefined && borne === null) return props.side;
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: props.axis,
      value: prop ?? `${props.side}Hand`,
      reason:
        prop === undefined
          ? `the ${props.side} hand bears on a support as the act starts`
          : `the ${props.side} hand holds ${prop} as the act starts`,
      fix: `release the ${props.side} hand before the act, or use the other hand`,
    });
  }

  /**
   * Require another performer to act with.
   *
   * @param context The occurrence's context.
   * @param props The partner and the template's input that named it.
   * @returns The partner's subject.
   * @throws {AutoMovieMotionHumanRefusal} `participant` on `axis` when none is
   *   named or the performer names itself (fix: name another performer).
   */
  export function partner(
    context: IAutoMovieMotionHumanActionContext,
    props: AutoMovieMotionHumanEntry.IPartner,
  ): string {
    if (props.partner !== undefined && props.partner !== context.subject)
      return props.partner;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: props.axis,
      value: props.partner ?? null,
      reason:
        props.partner === undefined
          ? "the act needs another performer, and none is named"
          : `${context.subject} cannot act with itself`,
      fix: `set ${props.axis} to another performer`,
    });
  }

  /** A prop a hand must hold (`held`). */
  export interface IHeld {
    /** The prop's subject. */
    prop: string;

    /** The hand that must hold it; either when absent. */
    side?: AutoMovieHumanSide;

    /** The template's input that named the prop. */
    axis: string;
  }

  /** A hand that must be free (`free`). */
  export interface IFree {
    /** The hand. */
    side: AutoMovieHumanSide;

    /** The template's input that chose the hand. */
    axis: string;
  }

  /** The performer an act needs (`partner`). */
  export interface IPartner {
    /** The partner's subject; none is named when absent. */
    partner: string | undefined;

    /** The template's input that named it. */
    axis: string;
  }
}
