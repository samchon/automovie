import type { AutoMovieBodySide, IAutoMovieFrameReference } from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { OPEN } from "../statement/OPEN";
import { at } from "../statement/at";
import { bodyOf } from "../statement/bodyOf";
import { keptFrom } from "../statement/keptFrom";
import { onPart } from "../statement/onPart";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { beat } from "../whole-body/beat";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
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
export function fightCourse({ body, stood, ground, lead, blow = null }: fightCourse.IWay): Omit<AutoMovieMotionPassage.ICourse, keyof IAutoMovieMotionStart> {
  const { legs } = limbsOf(body);
  const { hipsAt, footRaised, footing } = standsOn({ body, stood });
  const { placed } = stanceWays({ body, stood });
  const rear: AutoMovieBodySide = otherOf(lead);
  const root = (x: number, y: number, z: number, degrees: number): IAutoMovieMotionPlacing => ({ ...hipsAt(legs({ x, y, z })), facing: Math.atan2(Math.sin(degrees * RADIANS), Math.cos(degrees * RADIANS)) / RADIANS });
  const pivots = (side: AutoMovieBodySide, from: string, to: string | null): AutoMovieMotionPassage.ICourse.IContact => ({
    a: ground, b: onPart(body, `${side}ToePads`), hold: { ...keptFrom(from === "begin" ? stood : at(`goes/${from}`)), turnX: OPEN, turnY: OPEN }, from, to, sets: null,
  });
  const taken: AutoMovieMotionPassage.ICourse["beats"] = [
    beat("still", 0.3), beat("loads", 0.3, { root: root(0.064 * outOf(rear), -0.021, 0, 0), sets: "still" }), beat("passes", 0.12, { named: [footRaised(lead, legs({ y: 0.053, z: MIDDLE }))] }), beat("guard", 0.18, { root: root(0, -0.064, MIDDLE, 0) }),
  ];
  const steps = FOOT_PARTS.map((part) => footing(`${lead}${part}`, {}, { from: "begin", to: "loads", sets: null }));
  const heel = footing(`${rear}Heel`, {}, { from: "begin", to: "guard", sets: null });
  if (blow === null) return {
    beats: taken, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }, { bodies: [bodyOf.id(body)], from: "guard", to: null }],
    contacts: [...steps, heel, placed(lead, legs({ z: STANCE }), { from: "guard", to: null, sets: null }), pivots(rear, "begin", null)],
  };
  const { kicks = null, switches = false, winds = 0.35, drives, faces, push = 0.107, sinks = 0.075 } = blow;
  const [front, behind]: readonly [AutoMovieBodySide, AutoMovieBodySide] = switches ? [rear, lead] : [lead, rear];
  const support: AutoMovieBodySide | null = kicks === null ? null : kicks === front ? behind : front;
  const over = support === null ? { x: 0, z: MIDDLE } : { x: 0.075 * outOf(support), z: (support === front ? STANCE : 0) + 0.043 };
  const leaves: string = switches ? "hops" : support === null ? "" : "bears";
  /** Where a foot stands from the guard on. */
  const stands = (side: AutoMovieBodySide) => legs({ z: side === front ? STANCE : 0 });
  return {
    balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }],
    beats: [
      ...taken,
      ...(switches ? [beat("hops", 0.12, { root: root(0, -0.075, MIDDLE, 0) }), beat("swapped", 0.14, { root: root(0, -0.086, MIDDLE, 0) })] : []),
      ...(kicks === null ? [
        beat("winds", winds, { root: root(0, -sinks, MIDDLE - 0.032, faces[0]) }), beat("drives", drives, { root: root(0, -0.075, MIDDLE + push, faces[1]) }), beat("settles", 0.5, { root: root(0, -0.064, MIDDLE, 0) }),
      ] : [
        beat("bears", 0.3, { root: root(over.x, -sinks, over.z, faces[0] / 2) }), beat("winds", winds, { root: root(over.x, -sinks, over.z, faces[0]) }), beat("drives", drives, { root: root(over.x, -sinks, over.z + push, faces[1]) }),
        // A turn that went more than half way round goes on, and a smaller one comes back.
        beat("draws", 0.28, { root: root(over.x, -0.053, over.z, Math.abs(faces[1]) > 200 ? Math.sign(faces[1]) * 320 : faces[1] / 2), named: [footRaised(kicks, legs({ y: 0.321 }))] }), beat("lands", 0.3, { root: root(0, -0.064, MIDDLE, 0) }), beat("stands", 0.3),
      ]),
    ],
    contacts: [
      ...steps, heel, placed(lead, legs({ z: STANCE }), { from: "guard", to: leaves === "" ? null : leaves, sets: null }), pivots(rear, "begin", support === rear && !switches || leaves === "" ? null : leaves),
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

    /** How the body goes with a blow. `null` or absent, it only takes the stance and keeps it. */
    readonly blow?: IStruck | null;
  }

  /** How the body goes with a blow, its degrees counted to the left. */
  export interface IStruck extends Required<Pick<IBlow, "drives" | "faces">>, Pick<IBlow, "switches" | "push" | "sinks"> {
    /** The foot that strikes. `null` where another end does, and both feet stay on the ground. */
    readonly kicks?: AutoMovieBodySide | null;

    /** Seconds until the blow turns. */
    readonly winds?: number;
  }
}

/** From one foot to the other one ahead, as a share of the leg, and the middle between them. */
const STANCE: number = 0.342;
const MIDDLE: number = STANCE / 2;
const RADIANS: number = Math.PI / 180;
