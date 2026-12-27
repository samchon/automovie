import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberLength,
  IAutoMovieNumberSum,
} from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { sum } from "../statement/sum";
import { FINGERS } from "../whole-body/FINGERS";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import type { IArm } from "../whole-body/IArm";
import { SIDES } from "../whole-body/SIDES";
import { floorWays } from "../whole-body/floorWays";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import { sized } from "../whole-body/sized";
import { spreadsOf } from "../whole-body/spreadsOf";
import { stanceWays } from "../whole-body/stanceWays";
import { standsOn } from "../whole-body/standsOn";
import type { IExerciseCourse } from "./IExerciseCourse";

/** Whoever does an exercise, with the lengths of that body and the side that works, in which every exercise is stated. */
export function exerciseBody(
  { side, count, alternates, seconds, on, ...who }: exerciseBody.IWho,
) {
  const { body, stood, ground } = who;
  const { leg, arm, arms, legs } = limbsOf(body);
  const { footing, footRaised } = standsOn(who);
  const spreads = spreadsOf(body);
  const other: AutoMovieBodySide = otherOf(side);
  const part = (name: string): IAutoMovieFrameReference => onPart(body, name);
  const times = (usual: number): readonly number[] => Array.from(
    { length: count ?? usual },
    (_, index) => index + 1,
  );

  /** A share of a length, or degrees, to a side of the body, as counted to the left. */
  const aside = (own: AutoMovieBodySide, value: number): IAutoMovieNumberSum => sum(
    { value, factor: outOf(own) },
  );

  /** So many arms to the own side of a hand, up and ahead of the chest. */
  const reach = (
    out: number,
    up: number,
    ahead: number,
  ): Readonly<Record<"out" | "up" | "ahead", IAutoMovieNumberLength>> => ({
    out: arm(out),
    up: arm(up),
    ahead: arm(ahead),
  });

  /** Both hands alike. */
  const both = (
    at: NonNullable<IExerciseCourse.IHand["at"]>,
    fingers: IExerciseCourse.IHand["fingers"] = FINGERS.eased,
  ): NonNullable<IExerciseCourse.IPosition["hands"]> => ({
    left: { at, fingers },
    right: { at, fingers },
  });

  /** Both arms alike by their joints. */
  const armed = (
    own: IArm,
    fingers: IExerciseCourse.IHand["fingers"] = FINGERS.eased,
  ): NonNullable<IExerciseCourse.IPosition["hands"]> => ({
    left: { arm: own, fingers },
    right: { arm: own, fingers },
  });

  /** Both sides in turn. */
  const alternating = (usual: number): exerciseBody.ISides => ({
    length: count ?? usual,
    alternate: true,
  });
  const same = (usual: number): exerciseBody.ISides => ({
    length: count ?? usual,
    alternate: false,
  });

  return {
    /** The side that works or begins, and the other one. */
    side, other, on, ground,
    leg, arm, legs, aside, reach, both, armed, part, times, footing, footRaised, spreads,

    /** The side that works in each repetition: the same one, both in turn, or as the author says. */
    same, alternating, turns: alternates ? alternating : same,

    /** Repetitions whose sides are given. Those that come again with the same sides are the passes of one cycle. */
    set: (
      { length, alternate }: exerciseBody.ISides,
      write: (side: AutoMovieBodySide) => IExerciseCourse.IRepetition,
    ): IExerciseCourse.ISet => {
      const pattern = alternate && length > 1 ? [write(side), write(other)] : [write(side)];
      // A numbered beat can interrupt a pass only if this exercise has it on that turn.
      const individual = seconds.some((beat) => {
        const match = /(\d+)(?:x\d+)?$/.exec(beat);
        if (match === null) return false;
        const turn = Number(match[1]);
        return turn >= 1 && turn <= length && pattern[(turn - 1) % pattern.length]!.positions.some(
          ({ name, as }) => (as === undefined ? `${name}${turn}` : as(turn)) === beat,
        );
      });
      if (!individual && length % pattern.length === 0)
        return { count: length / pattern.length, turns: pattern };
      return { count: 1, turns: Array.from({ length }, (_, turn) => pattern[turn % pattern.length]!) };
    },

    /** Both ends of both feet where they stood, from the begin on. */
    feet: (): readonly IExerciseCourse.IRest[] => SIDES.flatMap((foot) => FOOT_PARTS.map((
      end,
    ): IExerciseCourse.IRest => {
      const name = `${foot}${end}`;
      return { part: name, since: "begin", sets: null, on: (span) => footing(name, {}, span) };
    })),

    /** Parts that bear the body at the end of a way down. */
    down: (
      way: floorWays.IWay,
      parts: readonly string[],
    ): readonly IExerciseCourse.IRest[] => parts.map((
      name,
    ) => {
      const { from, to: _to, sets, hold = {}, ...first } = way.on(name, null);
      return { part: name, since: from, sets, on: (span, lay) => ({ ...first, hold: lay === undefined ? hold : laid(hold, lay), ...span }) };
    }),

    /** Ways down to the ground, whose first foot is that of the side that works. */
    floor: floorWays({ ...who, first: side }),
    into: stanceWays(who).into,

    /** From one shoulder to the other. */
    shoulders: sized.of({ body, from: "leftUpperArm", to: "rightUpperArm" }, 1),

    /** Hips that have risen by so many legs, or sunk where it is negative, wherever the feet let them be. */
    risen: (legs: number): sized.IOpenShift => ({ x: null, y: leg(legs), z: null }),

    /** A part so far from where it was as the body stood. An axis that is not stated is open. */
    gone: (name: string, place: sized.IShift): IAutoMovieMotionPlacing => ({ frame: part(name), in: held(part(name), stood), place, spread: spreads.chest }),

    /** Both ends of a foot at a place, where it stood when none is stated. */
    stands: (
      foot: AutoMovieBodySide,
      from: string,
      to: string | null,
      place: sized.IShift = {},
    ): readonly IContact[] => FOOT_PARTS.map((
      end,
    ) => footing(`${foot}${end}`, place, { from, to, sets: null })),

    /** Both feet where they stood, all the time. */
    planted: (): readonly IContact[] => SIDES.flatMap((foot) => FOOT_PARTS.map((
      end,
    ) => footing(`${foot}${end}`, {}, { from: "begin", to: null, sets: null }))),

    /** A part at a place that the chest carries, in arms to its own side, up and ahead. */
    onChest: (
      name: string,
      own: AutoMovieBodySide,
      x: number,
      y: number,
      z: number,
    ): IAutoMovieMotionPlacing => ({ frame: part(name), in: part("chest"), place: arms({ x: aside(own, x), y, z }), spread: spreads.chest }),

    /** The chest turned to the left by degrees while the hips face ahead. */
    twisted: (
      degrees: sized.IShare,
      angle: number = 6,
    ): IAutoMovieMotionPlacing => ({ frame: part("chest"), in: held(part("chest"), stood), facing: degrees, spread: { ...spreads.chest, angle } }),
  };
}
export namespace exerciseBody {
  /** Which side works in successive repetitions, beginning on the chosen side. */
  export interface ISides {
    /** Total repetitions, counting both sides. */
    readonly length: number;

    /** Whether to change sides after each repetition. */
    readonly alternate: boolean;
  }

  /** Who exercises, on what, with which side and how often. */
  export interface IWho extends Omit<floorWays.IWho, "lay" | "first"> {
    readonly side: AutoMovieBodySide;

    /** Repetitions. Those that are usual for the exercise when absent. */
    readonly count: number | undefined;

    /** Whether the sides change from one repetition to the next. */
    readonly alternates: boolean;

    /** Names of the beats that the author times. */
    readonly seconds: readonly string[];

    readonly on: IOn;
  }

  /** A bench, a box or a wall that an exercise needs. */
  export interface IOn {
    /** The place that bears the body, with `+Y` out of the thing and `+Z` ahead of the body. */
    readonly site: IAutoMovieFrameReference;
  }

  /** The body as the exercises take it. */
  export type IBody = ReturnType<typeof exerciseBody>;
}

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** The same directions, of which those that are kept are the ones at a moment. */
function laid(
  hold: IAutoMovieDirections,
  lay: IAutoMovieInstantReference,
): IAutoMovieDirections {
  return Object.fromEntries(
    Object.entries(hold).map(([axis, direction]) => [
      axis,
      direction?.type === "kept" ? { type: "kept", at: lay } : direction,
    ]),
  );
}
