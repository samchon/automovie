import type { AutoMovieBodySide, IAutoMovieFrameReference } from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { OPEN } from "../statement/OPEN";
import { UP } from "../statement/UP";
import { ZERO } from "../statement/ZERO";
import { at } from "../statement/at";
import { bodyOf } from "../statement/bodyOf";
import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { keptFrom } from "../statement/keptFrom";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { turnedBy } from "../statement/turnedBy";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { spreadsOf } from "../whole-body/spreadsOf";
import { beat } from "../whole-body/beat";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { stanceWays } from "../whole-body/stanceWays";
import { standsOn } from "../whole-body/standsOn";
import type { IBlow } from "./IBlow";

/**
 * A body steps out of standing into a fighting stance and, where a blow is stated, strikes out of
 * it, while the blow itself says what the striking end does. It is the way of a course with the id
 * `goes`.
 *
 * Its beats are `still`, `loads`, `passes` and `guard`, where the stance is taken. A blow adds
 * `winds`, `drives`, where it lands, and `settles`. With a kick the foot leaves at `bears`, which
 * comes before `winds`, and behind `drives` come `draws`, `lands` and `stands` instead.
 */
export function fightCourse({ body, stood, ground, lead, stance, blow = null }: fightCourse.IWay): Omit<AutoMovieMotionPassage.ICourse, keyof IAutoMovieMotionStart> {
  const { leg, legs } = limbsOf(body);
  const { footRaised, footing, massOver } = standsOn({ body, stood });
  const { placed } = stanceWays({ body, stood });
  const spreads = spreadsOf(body);
  const rear: AutoMovieBodySide = otherOf(lead);
  const base: IAutoMovieFrameReference = held(onPart(body), stood);
  const stanceLength: number = stance?.length ?? STANCE;
  const middle: number = stanceLength / 2;
  const hipsDrop: number = stance?.hipsDrop ?? 0.064;
  const passLift: number = stance?.passLift ?? 0.053;
  /** The hips at a place or with open horizontal coordinates, facing stated degrees to the left without wrapping. */
  const facingAt = (place: { readonly x?: number; readonly y?: number | null; readonly z?: number }, degrees: number): IAutoMovieMotionPlacing => ({
    frame: onPart(body),
    in: shifted(base, place.x === undefined && place.z === undefined ? undefined : legs({ ...(place.x === undefined ? {} : { x: place.x }), ...(place.z === undefined ? {} : { z: place.z }) }), turnedBy("y", degrees)),
    place: { ...(place.x === undefined ? {} : { x: 0 }), ...(place.y === undefined || place.y === null ? {} : { y: leg(place.y) }), ...(place.z === undefined ? {} : { z: 0 }) },
    facing: 0, spread: spreads.hips,
  });
  /** Whole turns that keep the stated sense when a beat turns by more than half a circle from the one before. */
  const turns = (from: string, before: number, degrees: number): Pick<AutoMovieMotionPassage.ICourse.IBeat, "turns"> => {
    const delta: number = degrees - before;
    const count: number = Math.abs(delta) <= 180 ? 0 : Math.sign(delta) * Math.ceil((Math.abs(delta) - 180) / 360);
    return count === 0 ? { turns: null } : {
      turns: { from, frame: onPart(body), in: shifted(base, undefined, turnedBy("y", degrees)), axis: UP, count, hold: { turnY: ZERO } },
    };
  };
  const pivots = (side: AutoMovieBodySide, from: string, to: string | null): AutoMovieMotionPassage.ICourse.IContact => ({
    a: ground, b: onPart(body, `${side}ToePads`), hold: { ...keptFrom(from === "begin" ? stood : at(`goes/${from}`)), turnX: OPEN, turnY: OPEN }, from, to, sets: null,
  });
  const taken: AutoMovieMotionPassage.ICourse["beats"] = [
    beat("still", stance?.still ?? 0.3), beat("loads", stance?.loads ?? 0.3, { root: facingAt({}, 0), named: [massOver({ [`${rear}Sole`]: 1 })], sets: "still" }),
    beat("passes", stance?.passes ?? 0.12, { named: [footRaised(lead, legs({ y: passLift, z: middle }))] }), beat("guard", stance?.guard ?? 0.18, { root: facingAt({ x: 0, y: -hipsDrop, z: middle }, 0) }),
  ];
  const steps = FOOT_PARTS.map((part) => footing(`${lead}${part}`, {}, { from: "begin", to: "loads", sets: null }));
  const heel = footing(`${rear}Heel`, {}, { from: "begin", to: "guard", sets: null });
  if (blow === null) return {
    beats: taken, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }, { bodies: [bodyOf.id(body)], from: "guard", to: null }],
    contacts: [...steps, heel, placed(lead, legs({ z: stanceLength }), { from: "guard", to: null, sets: null }), pivots(rear, "begin", null)],
  };
  const { kicks = null, switches = false, winds = 0.35, drives, faces, draws, push = 0.107, sinks = 0.075, settles = 0.5, hopTimes, kickTimes } = blow;
  const [front, behind]: readonly [AutoMovieBodySide, AutoMovieBodySide] = switches ? [rear, lead] : [lead, rear];
  const support: AutoMovieBodySide | null = kicks === null ? null : kicks === front ? behind : front;
  const over: IAutoMovieMotionPlacing | null = support === null ? null : massOver({ [`${support}ToePads`]: 1 });
  const driven: IAutoMovieMotionPlacing | null = support === null ? null : push === 0 ? over! : {
    ...over!, in: shifted({ type: "aligned", place: facing(onPart(body, `${support}ToePads`)), attitude: base }, legs({ z: push })),
  };
  const leaves: string = switches ? "hops" : support === null ? "" : "bears";
  /** Where a foot stands from the guard on. */
  const stands = (side: AutoMovieBodySide) => legs({ z: side === front ? stanceLength : 0 });
  return {
    balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }],
    beats: [
      ...taken,
      ...(switches ? [beat("hops", hopTimes?.hops ?? 0.12, { root: facingAt({ x: 0, y: -0.075, z: middle }, 0) }), beat("swapped", hopTimes?.swapped ?? 0.14, { root: facingAt({ x: 0, y: -0.086, z: middle }, 0) })] : []),
      ...(kicks === null ? [
        beat("winds", winds, { root: facingAt({ x: 0, y: -sinks, z: middle - 0.032 }, faces[0]), ...turns(switches ? "swapped" : "guard", 0, faces[0]) }),
        beat("drives", drives, { root: facingAt({ x: 0, y: -0.075, z: middle + push }, faces[1]), ...turns("winds", faces[0], faces[1]) }),
        beat("settles", settles, { root: facingAt({ x: 0, y: -hipsDrop, z: middle }, 0), ...turns("drives", faces[1], 0) }),
      ] : [
        beat("bears", kickTimes?.bears ?? 0.3, { root: facingAt({ y: -sinks }, faces[0] / 2), named: [over!], ...turns(switches ? "swapped" : "guard", 0, faces[0] / 2) }),
        beat("winds", winds, { root: facingAt({ y: -sinks }, faces[0]), named: [over!], ...turns("bears", faces[0] / 2, faces[0]) }),
        beat("drives", drives, { root: facingAt({ y: -sinks }, faces[1]), named: [driven!], ...turns("winds", faces[0], faces[1]) }),
        beat("draws", kickTimes?.draws ?? 0.28, { ...(draws === undefined ? {} : { root: facingAt({}, draws), ...turns("drives", faces[1], draws) }), named: [over!, footRaised(kicks, legs({ y: kickTimes?.drawLift ?? 0.321 }))] }),
        beat("lands", kickTimes?.lands ?? 0.3, { root: facingAt({ x: 0, y: -hipsDrop, z: middle }, 0) }), beat("stands", kickTimes?.stands ?? 0.3),
      ]),
    ],
    contacts: [
      ...steps, heel, placed(lead, legs({ z: stanceLength }), { from: "guard", to: leaves === "" ? null : leaves, sets: null }), pivots(rear, "begin", support === rear && !switches || leaves === "" ? null : leaves),
      ...(switches ? [placed(front, stands(front), { from: "swapped", to: "bears", sets: "hops" }), placed(behind, stands(behind), { from: "swapped", to: "bears", sets: "hops" })] : []),
      // The foot that bears turns on its ball.
      ...(support === null || (support === rear && !switches) ? [] : [pivots(support, "bears", null)]), ...(kicks === null ? [] : [placed(kicks, stands(kicks), { from: "lands", to: null, sets: null })]),
    ],
  };
}
export namespace fightCourse {
  /** Who fights, and how the body goes. */
  export interface IWay extends standsOn.IStanding {
    /** The level ground below the body. */
    readonly ground: IAutoMovieFrameReference;

    /** The foot that is ahead in the stance. */
    readonly lead: AutoMovieBodySide;

    /** Authored stance timing and offsets. */
    readonly stance?: IStance;

    /** How the body goes with a blow. `null` or absent, it only takes the stance and keeps it. */
    readonly blow?: IStruck | null;
  }

  /** Authored stance step durations and leg-share offsets. */
  export interface IStance {
    readonly still: number;
    readonly loads: number;
    readonly passes: number;
    readonly guard: number;
    readonly length: number;
    readonly passLift: number;
    readonly hipsDrop: number;
  }

  /** How the body goes with a blow, its degrees counted to the left. */
  export interface IStruck extends Required<Pick<IBlow, "drives" | "faces">>, Pick<IBlow, "draws" | "switches" | "push" | "sinks"> {
    /** The foot that strikes. `null` where another end does, and both feet stay on the ground. */
    readonly kicks?: AutoMovieBodySide | null;

    /** Seconds until the blow turns. */
    readonly winds?: number;

    /** Seconds to settle after a punch or knee. */
    readonly settles?: number;

    /** Switch-step durations. */
    readonly hopTimes?: { readonly hops: number; readonly swapped: number };

    /** Kick beat durations and draw lift. */
    readonly kickTimes?: { readonly bears: number; readonly draws: number; readonly lands: number; readonly stands: number; readonly drawLift: number };
  }
}

/** From one foot to the other one ahead, as a share of the leg. */
const STANCE: number = 0.342;
