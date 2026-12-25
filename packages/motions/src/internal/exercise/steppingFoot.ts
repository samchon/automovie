import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { exerciseBody } from "./exerciseBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** One foot that stands where it stood at the begin, except on some ways. */
export function steppingFoot(p: exerciseBody.IBody, side: AutoMovieBodySide, ways: readonly steppingFoot.IWay[]): readonly IContact[] {
  const back = (way: steppingFoot.IWay | undefined, to: string | null): readonly IContact[] => {
    const span = { from: way?.comes ?? "begin", to };
    return [p.footing(`${side}Heel`, {}, { ...span, sets: way?.lowers ?? null }), p.footing(`${side}ToePads`, {}, { ...span, sets: null })];
  };
  return [...ways.flatMap((way, index) => [...back(ways[index - 1], way.leaves), ...way.between]), ...back(ways.at(-1), null)];
}
export namespace steppingFoot {
  /** A time in which a foot is not where it stood at the begin. */
  export interface IWay {
    /** Position at which it goes, and at which it is back. */
    readonly leaves: string;
    readonly comes: string;

    /** Position from which the heel goes down again over toes that stay. Absent, the foot comes through the air. */
    readonly lowers?: string;

    /** What it touches meanwhile. */
    readonly between: readonly IContact[];
  }
}
