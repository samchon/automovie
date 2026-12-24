import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { setCase } from "./setCase";

/**
 * The person `a` stands on one foot while the other one does something else, and then on both
 * again: the act `goes`, whose moments are `still`, `loads`, where the foot leaves, `returns`,
 * where it sets out for its place, `lands` and `stands`.
 */
export function oneFootWay({ side, still = 0.3, loads = 0.4, lasts, lands = 0.4, sinks = 0.03, back = 0 }: oneFootWay.IWay): IAutoMovieStagingGroup {
  const [other, out] = side === "left" ? (["right", -1] as const) : (["left", 1] as const);
  const over = setCase.hipsAt({ x: limbs.stance(0.4 * out), ...limbs.legs({ y: -sinks, z: -back }) });
  return AutoMovieMotionPassage.course({
    id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
    beats: [
      beat("still", still), beat("loads", loads, { root: over, sets: "still" }), beat("returns", lasts, { root: over }), beat("lands", lands, { root: over }), beat("stands", 0.4, { root: setCase.hipsAt({}) }),
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: "loads", sets: null })), ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "lands", to: null, sets: "returns" })),
      ...FOOT_PARTS.map((part) => footing(`${other}${part}`, {}, { from: "begin", to: null, sets: null })),
    ],
  });
}
export namespace oneFootWay {
  /** For how long which foot is up. */
  export interface IWay {
    /** The foot that leaves. */
    readonly side: AutoMovieHumanSide;

    /** Seconds of standing and until the foot leaves. */
    readonly still?: number;
    readonly loads?: number;

    /** Seconds until it sets out for its place, and until it is there. */
    readonly lasts: number;
    readonly lands?: number;

    /** Legs by which the hips sink and go back over the foot that stands. */
    readonly sinks?: number;
    readonly back?: number;
  }
}
