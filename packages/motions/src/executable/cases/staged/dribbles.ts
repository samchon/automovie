import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionJuggling } from "../../../templates/activity/exercise/AutoMovieMotionJuggling";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { ballAct } from "./ballAct";
import { ballGrip } from "./ballGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { propAct } from "./propAct";

/**
 * The person `a` bounces a basketball beside the body: the act `dribble`, in which the hand and the
 * ground touch the ball in turn. The hand meets it on its way up, goes along and pushes it down.
 *
 * One bounce takes 0.8 s, of which the ball is a quarter of a second in the hand.
 */
export function dribbles(side: AutoMovieBodySide, count: number): readonly IAutoMovieStagingStatement[] {
  const out: number = outOf(side);
  const [ball, palm] = [onPart("ball", "grip"), onPart("a", `${side}Palm`)];
  const on: ballGrip.IPlace = { on: ball, radius: ballAct.RADIUS.basketball, up: 90 };
  const palmAt = (share: number, y: number): AutoMovieMotionReach.IRepeat.IPlace =>
    ({ end: palm, target: bodyWish.aimed("a", { x: 0.34 * out, y, z: 0.32 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }), hold: LEVEL, share, sets: null });
  const { a, b, hold } = ballGrip.touch(side, on, { from: "begin", to: null, sets: null });
  const lies: IAutoMovieMotionJoin = { a, b, ...(hold === undefined ? {} : { hold }) };
  const grounds: IAutoMovieMotionJoin = { a: shifted(onPart("ground", "top"), limbs.metres({ x: 0.34 * out, z: 0.32 })), b: shifted(ball, { y: -ballAct.RADIUS.basketball }, turnedBy("z", 180)), hold: ANYWHERE };
  return [
    inHand.holds("ball", ballGrip.join(side, on), at("dribble/thrown")), propAct.shapes("the hand opens", STAGE_START, side, FINGERS.cupped, 0.3, null),
    AutoMovieMotionJuggling.juggle({
      id: "dribble", location: here(), from: at(STAGE_START.id, 0.3), prepares: 0.6, before: [], after: [lies], lasts: null,
      pattern: {
        period: { least: BOUNCE, most: BOUNCE }, count, places: [palmAt(CATCH, 0.98), palmAt((1 + CATCH) / 2, 1.04), palmAt(1, 0.92)],
        touches: [{ ...grounds, from: GROUND, to: GROUND + 0.0125, sets: null }, { ...lies, from: CATCH, to: 1, sets: null }],
      },
      stance: { ...UNSTATED, named: [{ frame: palm, in: bodyWish.aimed("a", { x: 0.34 * out, y: 0.92, z: 0.32 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }), place: { x: 0, y: 0, z: 0 }, spread: { distance: 0.03, angle: 15 } }] },
    }),
    bodyWish.goes("the hips sink", "a", undefined, { at: at("dribble/thrown"), from: at(STAGE_START.id, 0.3) }, { y: 0.84, z: -0.06 }), metBy(["ball"], ["ground"], { type: "solid" }),
    ...["dribble/thrown", "dribble/caught"].map((when) => seen.apart(ball, palm, when, { most: ballAct.RADIUS.basketball + 0.02 })), seen.past(ball, "hips", { x: out, y: 0, z: 0 }, "dribble/thrown", { least: limbs.metre(0.25) }),
    // It never sinks into the ground and comes back to the hand.
    seen.past(ball, onPart("ground", "top"), AXES.up, ["dribble/thrown", "dribble/caught"], { least: ballAct.RADIUS.basketball - 0.015, most: 1 }),
  ];
}
export namespace dribbles {
  /** Seconds of the whole act. */
  export function lasts(count: number): number {
    return 0.3 + 0.6 + count * BOUNCE + 0.5;
  }
}

/** Seconds of a bounce, and shares of it at which the ball is on the ground and in the hand again. */
const BOUNCE: number = 0.8;
const GROUND: number = 0.3125;
const CATCH: number = 0.6875;

const SOME = bounded(20);
const LEVEL: IAutoMovieDirections = { turnX: SOME, turnY: OPEN, turnZ: SOME };
const ANYWHERE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
