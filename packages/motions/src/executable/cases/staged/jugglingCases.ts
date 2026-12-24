import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionJuggling } from "../../../templates/activity/exercise/AutoMovieMotionJuggling";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { ballGrip } from "./ballGrip";
import { bodySeen as seen } from "./bodySeen";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { propAct } from "./propAct";
import { standingCase } from "./standingCase";

type IPlace = AutoMovieMotionReach.IRepeat.IPlace;
type ITouch = AutoMovieMotionReach.IRepeat.ITouch;

/** Balls that go round between both hands. All metres and seconds are chosen for the grown person of the cases. */
export function jugglingCases(): readonly IStagedCase[] {
  return [twoBalls()];
}

/**
 * Two balls go round one way: the right hand throws each one high to the left hand, and the left
 * hand gives it low back to the right one. One pass takes both balls once round.
 */
function twoBalls(): IStagedCase {
  return standingCase("juggling-two-balls-31", 0.3 + PREPARES + 2 * PASS + 0.8, () => [
    AutoMovieMotionJuggling.juggle({
      id: "juggle", location: here(), from: at(STAGE_START.id, 0.3), prepares: PREPARES, lasts: null, before: [], after: SIDES.map((side) => lying(side, ballOf(side))),
      stance: {
        ...UNSTATED, named: SIDES.map((side) => ({ frame: onPart("a", `${side}Palm`), in: handAt(side, OUTER), place: { x: 0, y: 0, z: 0 }, spread: { distance: 0.03, angle: 12 } })),
      },
      pattern: {
        period: { least: PASS, most: PASS }, count: 2,
        // A hand throws a second after its throw before, and catches the next ball shortly after it.
        places: [
          placed("left", 0.5, INNER), placed("left", 0.64, OUTER), placed("left", 0.9, LOW), placed("left", 1.5, INNER), placed("left", 1.64, OUTER), placed("left", 1.9, LOW),
          placed("right", 0.64, INNER), placed("right", 0.82, LOW), placed("right", 1, OUTER), placed("right", 1.64, INNER), placed("right", 1.82, LOW), placed("right", 2, OUTER),
        ],
        touches: [touched("left", "ballRight", 0.64, 1.5), touched("right", "ballRight", 1.64, 2), touched("left", "ballLeft", 0, 0.5), touched("right", "ballLeft", 0.64, 1), touched("left", "ballLeft", 1.64, 2)],
      },
    }),
    ...SIDES.map((side) => propAct.shapes(`${side} hand opens`, STAGE_START, side, FINGERS.eased, 0.3, null)), ...SIDES.map((side) => inHand.holds(ballOf(side), ballGrip.join(side, on(ballOf(side))), at("juggle/thrown"))), { ...after("high", at("juggle/thrown"), 0.32), location: here() },
    ...["juggle/thrown", "juggle/caught"].flatMap((when) => SIDES.map((side) => seen.apart(onPart(ballOf(side), "grip"), `${side}Palm`, when, { most: BALL + 0.02 }))),
    // Half way from hand to hand, the first throw is about half a metre over both.
    seen.moved(onPart("ballRight", "grip"), "juggle/thrown", "high", { least: 0.4, most: 0.6 }, seen.UP),
  ], undefined, () => SIDES.map((side) => inHand.placed(placeModel({ declaration: AutoMovieArchetypeBall.create({ location: here(), kind: "tennis", grip: "power", id: ballOf(side) }, 1), at: { x: 0, y: 0, z: 0 } }))));
}

/** The ball in the middle of a palm that looks up. */
function on(ball: string): ballGrip.IPlace {
  return { on: onPart(ball, "grip"), radius: BALL, up: -90 };
}

/** The same as two sites that face each other. */
function lying(side: AutoMovieHumanSide, ball: string): IAutoMovieMotionJoin {
  const { a, b, hold } = ballGrip.touch(side, on(ball), { from: "begin", to: null, sets: null });
  return { a, b, ...(hold === undefined ? {} : { hold }) };
}

/** A hand holds a ball between two seconds of the pass, from the catch to the throw. */
function touched(side: AutoMovieHumanSide, ball: string, from: number, to: number): ITouch {
  return { ...lying(side, ball), from: from / PASS, to: to / PASS, sets: null };
}

/** A palm passes a place at a second of the pass. */
function placed(side: AutoMovieHumanSide, second: number, place: handAt.IPlace): IPlace {
  return { end: onPart("a", `${side}Palm`), target: handAt(side, place), hold: LEVEL, share: second / PASS, sets: null };
}

function ballOf(side: AutoMovieHumanSide): string {
  return side === "left" ? "ballLeft" : "ballRight";
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Seconds until the first throw and in which both balls go once round, and metres from the middle of a ball to its skin. */
const PREPARES: number = 0.8;
const PASS: number = 2;
const BALL: number = 0.033;

/** Each palm looks up. It throws and catches at these places and swings low between them. */
const UPWARD = { fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 } } as const;
const OUTER: handAt.IPlace = { ...limbs.reach(0.414, -0.207, 0.552), ...UPWARD };
const INNER: handAt.IPlace = { ...limbs.reach(0.172, -0.207, 0.552), ...UPWARD };
const LOW: handAt.IPlace = { ...limbs.reach(0.293, -0.293, 0.552), ...UPWARD };

const SOME = { type: "bounded", least: -20, most: 20 } as const;
const LEVEL: IAutoMovieDirections = { turnX: SOME, turnY: SOME, turnZ: SOME };
