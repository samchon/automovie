import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { GROUND_TOP } from "./GROUND_TOP";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

/**
 * The person `a` steps into a fighting stance and strikes out of it, while a blow of its own says
 * what the striking end does: the act `goes`.
 *
 * Its moments are `still`, `loads`, `passes`, `guard`, where the stance is taken, `winds`, `drives`,
 * where the blow lands, and `settles`. With a kick the foot leaves at `bears`, which comes before
 * `winds`, and behind `drives` come `draws`, `lands` and `stands` instead.
 */
export function fightWay({ lead, kicks = null, switches = false, winds = 0.35, drives, faces, push = 0.1, sinks = 0.07 }: fightWay.IWay): IAutoMovieStagingGroup {
  const rear: AutoMovieBodySide = otherOf(lead);
  const [front, behind]: readonly [AutoMovieBodySide, AutoMovieBodySide] = switches ? [rear, lead] : [lead, rear];
  const root = (x: number, y: number, z: number, degrees: number): IAutoMovieMotionPlacing => ({ ...setCase.hipsAt(limbs.metres({ x, y, z })), facing: Math.atan2(Math.sin(degrees * RADIANS), Math.cos(degrees * RADIANS)) / RADIANS });
  const pivots = (side: AutoMovieBodySide, from: string, to: string | null): AutoMovieMotionPassage.ICourse.IContact => ({
    a: GROUND_TOP, b: onPart("a", `${side}ToePads`), hold: { ...keptFrom(from === "begin" ? STAGE_START : at(`goes/${from}`)), turnX: OPEN, turnY: OPEN }, from, to, sets: null,
  });
  const middle = STANCE / 2;
  const support: AutoMovieBodySide | null = kicks === null ? null : kicks === front ? behind : front;
  const over = support === null ? { x: 0, z: middle } : { x: 0.07 * outOf(support), z: (support === front ? STANCE : 0) + 0.04 };
  const leaves: string = switches ? "hops" : support === null ? "" : "bears";
  /** Where a foot stands from the guard on. */
  const at0 = (side: AutoMovieBodySide): stanceWay.IFoot => (side === front ? { z: limbs.inLegs(STANCE) } : { z: 0 });
  return AutoMovieMotionPassage.course({
    id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "loads" }],
    beats: [
      beat("still", 0.3), beat("loads", 0.3, { root: root(0.06 * outOf(rear), -0.02, 0, 0), sets: "still" }), beat("passes", 0.12, { named: [footRaised(lead, limbs.metres({ y: 0.05, z: middle }))] }), beat("guard", 0.18, { root: root(0, -0.06, middle, 0) }),
      ...(switches ? [beat("hops", 0.12, { root: root(0, -0.07, middle, 0) }), beat("swapped", 0.14, { root: root(0, -0.08, middle, 0) })] : []),
      ...(support === null ? [
        beat("winds", winds, { root: root(0, -sinks, middle - 0.03, faces[0]) }), beat("drives", drives, { root: root(0, -0.07, middle + push, faces[1]) }), beat("settles", 0.5, { root: root(0, -0.06, middle, 0) }),
      ] : [
        beat("bears", 0.3, { root: root(over.x, -sinks, over.z, faces[0] / 2) }), beat("winds", winds, { root: root(over.x, -sinks, over.z, faces[0]) }), beat("drives", drives, { root: root(over.x, -sinks, over.z + push, faces[1]) }),
        // A turn that went more than half way round goes on, and a smaller one comes back.
        beat("draws", 0.28, { root: root(over.x, -0.05, over.z, Math.abs(faces[1]) > 200 ? Math.sign(faces[1]) * 320 : faces[1] / 2), named: [footRaised(kicks!, limbs.metres({ y: 0.3 }))] }), beat("lands", 0.3, { root: root(0, -0.06, middle, 0) }), beat("stands", 0.3),
      ]),
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${lead}${part}`, {}, { from: "begin", to: "loads", sets: null })), footing(`${rear}Heel`, {}, { from: "begin", to: "guard", sets: null }),
      stanceWay.placed(lead, { z: limbs.inLegs(STANCE) }, { from: "guard", to: leaves === "" ? null : leaves, sets: null }, LEG), pivots(rear, "begin", support === rear && !switches || leaves === "" ? null : leaves),
      ...(switches ? [stanceWay.placed(front, at0(front), { from: "swapped", to: "bears", sets: "hops" }, LEG), stanceWay.placed(behind, at0(behind), { from: "swapped", to: "bears", sets: "hops" }, LEG)] : []),
      // The foot that bears turns on its ball.
      ...(support === null || (support === rear && !switches) ? [] : [pivots(support, "bears", null)]), ...(kicks === null ? [] : [stanceWay.placed(kicks, at0(kicks), { from: "lands", to: null, sets: null }, LEG)]),
    ],
  });
}
export namespace fightWay {
  /** How the body goes with a blow. */
  export interface IWay {
    /** The foot that is ahead in the stance. */
    readonly lead: AutoMovieBodySide;

    /** The foot that strikes. `null` where another end does, and both feet stay on the ground. */
    readonly kicks?: AutoMovieBodySide | null;

    /** Whether the feet change their places in a hop before. */
    readonly switches?: boolean;

    /** Seconds until the blow turns, and from there until it lands. */
    readonly winds?: number;
    readonly drives: number;

    /** Degrees by which the hips are turned to the left at both moments. More than half a turn goes all the way round. */
    readonly faces: readonly [winds: number, drives: number];

    /** By how much the hips go ahead with the blow, and sink before it, in metres as `limbs.metres` counts them. */
    readonly push?: number;
    readonly sinks?: number;
  }
}

const LEG = limbs.legOf("a");

/** Metres from one foot to the other one ahead, as `limbs.metres` counts them. */
const STANCE: number = 0.32;
const RADIANS: number = Math.PI / 180;
