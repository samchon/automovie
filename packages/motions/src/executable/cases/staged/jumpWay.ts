import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/**
 * The person `a` jumps off both feet, or off one foot after a step, while the hands do something
 * else: the act `goes`, whose moments are `still`, `low`, `takeoff`, `air`, half way through the
 * flight, `land`, `absorbed` and `stood`. A step has `loads`, `passes` and `plants` before `low`.
 */
export function jumpWay({ from = STAGE_START, still = 0.3, dips = 0.2, sinks = 0.45, pushes = 0.3, flight, ahead = 0, step, kicks }: jumpWay.IJump): IAutoMovieStagingGroup {
  const half: number = flight / 2;
  const start: number = step?.z ?? 0;
  const lands: number = start + ahead;
  const bears = SIDES.filter((side) => side !== step?.free);
  const [first, ...others] = [
    beat("still", still),
    ...(step === undefined ? [] : [
      beat("loads", 0.35, { root: setCase.hipsAt({ x: step.free === "right" ? -0.06 : 0.06, y: -0.02 }), sets: "still" }), beat("passes", 0.18, { named: [footRaised(step.free === "right" ? "left" : "right", { y: 0.1, z: start / 2 })] }), beat("plants", 0.17, { root: setCase.hipsAt({ y: -0.05, z: 0.45 * start }) }),
    ]),
    beat("low", step === undefined ? sinks : 0.14, { root: setCase.hipsAt({ y: -dips, z: start - (step === undefined ? 0.8 * dips : 0.05) }), named: [setCase.chestAt({ z: start + 0.1 - 0.3 * dips })], sets: step === undefined ? "still" : null }),
    beat("takeoff", pushes),
    // The knee of the free leg goes up with the body.
    beat("air", half, step === undefined ? {} : { named: [footRaised(step.free, { y: 0.62, z: start + ahead / 2 + 0.15 })] }), beat("land", half),
    beat("absorbed", 0.3, { root: setCase.hipsAt({ y: -0.2, z: lands - 0.14 }), named: [setCase.chestAt({ z: lands + 0.03 })], sets: "land" }), beat("stood", 0.5, { root: setCase.hipsAt({ z: lands }) }),
  ];
  return AutoMovieMotionPassage.course({
    id: "goes", location: here(), from, beats: [first!, ...others],
    balanced: [{ bodies: ["a"], from: "begin", to: step === undefined ? "low" : "loads" }, { bodies: ["a"], from: "stood", to: null }],
    contacts: [
      ...(step === undefined ? [] : [
        ...PARTS.map((part) => footing(`${bears[0]!}${part}`, {}, { from: "begin", to: "loads", sets: null })), footing(`${step.free}Heel`, {}, { from: "begin", to: "plants", sets: null }), footing(`${step.free}ToePads`, {}, { from: "begin", to: "low", sets: null }),
      ]),
      ...bears.flatMap((side) => [
        footing(`${side}Heel`, { z: start }, { from: step === undefined ? "begin" : "plants", to: "low", sets: null }), footing(`${side}ToePads`, { z: start }, { from: step === undefined ? "begin" : "plants", to: "takeoff", sets: null }),
      ]),
      ...SIDES.map((side) => stanceWay.placed(side, { z: lands }, { from: "land", to: null, sets: side === kicks ? "air" : "takeoff" })),
    ],
  });
}
export namespace jumpWay {
  /** A jump. */
  export interface IJump {
    /** When it begins. The begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;

    /** Seconds of standing, of sinking and of the push. */
    readonly still?: number;
    readonly sinks?: number;
    readonly pushes?: number;

    /** Metres by which the hips sink before. */
    readonly dips?: number;

    /** Seconds in the air, which say how high it goes, and metres that it goes ahead. */
    readonly flight: number;
    readonly ahead?: number;

    /** A step of the other foot, off which it jumps, and the metres of it. Off both feet when absent. */
    readonly step?: { readonly free: AutoMovieHumanSide; readonly z: number };

    /** A foot that another act leads until `air`. */
    readonly kicks?: AutoMovieHumanSide;
  }

  /** Seconds until `air` for a jump off both feet with the usual times. */
  export function top(flight: number): number {
    return 0.3 + 0.45 + 0.3 + flight / 2;
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PARTS = ["Heel", "ToePads"] as const;
