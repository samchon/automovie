import type { AutoMovieHumanSide, IAutoMovieDirections } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { setCase } from "./setCase";
import { sized } from "../../../internal/whole-body/sized";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type ISpan = Pick<IContact, "from" | "to" | "sets">;

/** The way of the person `a` from standing into another stance, one foot after the other, for the positions of `setCase`. */
export namespace stanceWay {
  /** Where a foot goes. */
  export interface IFoot {
    /** To the left and ahead of where it stood. */
    readonly x?: number;
    readonly z?: number;

    /** Degrees by which its toes turn to the left. */
    readonly turn?: number;
  }

  /** A stance. */
  export interface IStance {
    /** What the places of the feet are counted in, such as a leg of the person. Metres of the scene when absent. */
    readonly by?: sized.ISpan;

    /** Where each foot goes. An absent one stays. */
    readonly left?: IFoot;
    readonly right?: IFoot;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Hips, chest and arms in the stance. */
    readonly pose: Omit<setCase.IPosition, "name" | "arrives">;
  }

  /** The way into it. */
  export interface IWay {
    /** The positions, the last of which is `stance`. */
    readonly positions: readonly setCase.IPosition[];

    /** What touches before the feet are there. */
    readonly contacts: readonly IContact[];

    /** The feet in the stance, until a position or to the end. */
    readonly on: (to: string | null, sides?: readonly AutoMovieHumanSide[]) => readonly IContact[];

    /** Where the weight is kept on the way. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** Steps into a stance. */
  export function into(stance: IStance): IWay {
    const { first = "right", pose, by = null } = stance;
    const moving: readonly AutoMovieHumanSide[] = [first, first === "left" ? "right" as const : "left" as const].filter((side) => stance[side] !== undefined);
    const { arms, hands } = pose;
    /** The hips over a foot, which stands where it did or where it went. */
    const over = (side: AutoMovieHumanSide, went: boolean) => {
      const { x = 0, z = 0 }: IFoot = went ? stance[side] ?? {} : {};
      return sized.place(by, { x: x + 0.07 * out(side), y: -0.02, z });
    };
    const arrival = (index: number): string => (index === moving.length - 1 ? "stance" : `set${index}`);
    const leaving = (index: number): string => (index === 0 ? "loads" : arrival(index - 1));
    const came = (side: AutoMovieHumanSide): string | null => (moving.includes(side) ? arrival(moving.indexOf(side)) : null);
    return {
      positions: moving.length === 0 ? [{ ...pose, name: "stance", arrives: 0.8 }] : [
        { name: "loads", arrives: 0.35, hips: over(other(moving[0]!), false), arms, hands },
        ...moving.flatMap((side, index): readonly setCase.IPosition[] => {
          const { x = 0, z = 0 } = stance[side]!;
          const support = over(other(side), index > 0);
          const next: setCase.IPosition = index === moving.length - 1 ? { ...pose, name: "stance", arrives: 0.3 } : { name: arrival(index), arrives: 0.3, hips: over(side, true), arms, hands };
          return [{ name: `lift${index}`, arrives: 0.3, hips: support, arms, hands, feet: [footRaised(side, sized.place(by, { x: x / 2, y: 0.05, z: z / 2 }))] }, next];
        }),
      ],
      contacts: moving.flatMap((side, index) => PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: leaving(index), sets: null }))),
      on: (to, sides = SIDES) => sides.flatMap((side) => {
        const from: string | null = came(side);
        return from === null ? PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to, sets: null })) : [placed(side, stance[side]!, { from, to, sets: null }, by)];
      }),
      balanced: [{ bodies: ["a"], from: "begin", to: moving.length === 0 ? "stance" : "loads" }],
    };
  }

  /** The whole sole at a place, turned. The place counts in metres of the scene or in a length of the body. */
  export function placed(side: AutoMovieHumanSide, { x = 0, z = 0, turn = 0 }: IFoot, span: ISpan, by: sized.ISpan | null = null): IContact {
    const sole = onPart("a", `${side}Sole`);
    // The normal of a sole looks down, so its axes run and turn the other way round.
    return { a: facing(shifted(held(sole, STAGE_START), sized.place(by, { x: -x, z }), turnedBy("y", -turn))), b: sole, hold: FLAT, ...span };
  }

  /** A part of a foot stays on the ground where it is at the begin of the span, while the rest may come up. */
  export function stays(part: string, span: ISpan, turns: boolean = false): IContact {
    const kept: IAutoMovieDirections = keptFrom(span.from === "begin" ? STAGE_START : at(`set/${span.from}`));
    return { a: onPart("ground", "top"), b: onPart("a", part), hold: { ...kept, turnX: { type: "open" }, ...(turns ? { turnY: { type: "open" } } : {}) }, ...span };
  }

  function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "left" ? "right" : "left";
  }

  function out(side: AutoMovieHumanSide): number {
    return side === "left" ? 1 : -1;
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PARTS = ["Heel", "ToePads"] as const;

const ZERO = { type: "held", value: 0 } as const;
const SOME = { type: "bounded", least: -5, most: 5 } as const;
const FLAT: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: SOME, turnY: SOME, turnZ: SOME };
