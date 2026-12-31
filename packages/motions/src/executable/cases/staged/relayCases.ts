import { AutoMovieArchetypeRelayBaton } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionExchange } from "../../../templates/interaction/handling/AutoMovieMotionExchange";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { graspOf } from "./graspOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { runWay } from "./runWay";
import { standsUntil } from "./standsUntil";
import { shifted } from "../../../internal/statement/shifted";

/**
 * One runner comes up behind another one, who has begun to run, and passes something into the hand
 * that is held back: the touch alone, and a baton.
 *
 * Both run with the same steps. The second one begins four steps later, so that both have the same
 * speed and the same foot on the ground when their hands meet.
 */
export function relayCases(): readonly IStagedCase[] {
  return [
    relay("sport-relay-pass", [], () => [
      propAct.brings("holds back", at(STAGE_START.id, REACHES), [propAct.comes(onPart("b", "leftPalm"), behind({ x: 0, y: -0.2, z: -1 }, { x: 0, y: -1, z: 0.2 }), ARRIVES, ABOUT)], DWELL),
      AutoMovieMotionContact.hold({ id: "hands", location: here(), from: at(STAGE_START.id, REACHES), a: onPart("b", "leftPalm"), b: facing(onPart("a", "rightPalm")), hold: TOUCHES, arrives: ARRIVES, lasts: DWELL, stance: UNSTATED }),
      bodySeen.apart(onPart("a", "rightPalm"), onPart("b", "leftPalm"), "hands/contact", { most: 0.05 }), bodySeen.apart(onPart("a", "rightPalm"), onPart("b", "leftPalm"), "a goes/land15", { least: limbs.metre(0.2) }),
    ]),
    relay("sport-relay-pass-baton", [inHand.loose(partModel("baton", AutoMovieArchetypeRelayBaton.part({ massKg: 0.05 })))], baton),
  ];
}

/** The baton points ahead and down, and its front end comes into the palm of the one ahead. */
function baton(): readonly IAutoMovieStagingStatement[] {
  const grip = onPart("baton", "grip");
  const taken = propAct.worked(barGrip.join("left", { person: "b", on: grip, radius: BATON, x: 0.08, turn: 180 }));
  return [
    inHand.round("right", "baton", "grip", BATON, { x: -0.08 }, at("hands/leaves")),
    AutoMovieMotionExchange.handOver({
      id: "hands", location: here(), from: at(STAGE_START.id, REACHES), grip: null, dwell: DWELL, receives: UNSTATED, bearings: [], balanced: [], returns: [],
      offers: propAct.comes(grip, behind({ x: 0, y: 1, z: 1 }, AXES.right), ARRIVES, ALONG),
      answer: { type: "takes", grip: taken, closes: graspOf({ person: "b", side: "left", on: "baton" }), opens: { bends: digitBends("a", "right", "eased"), arrives: 0.12 }, holds: null },
    }),
    bodySeen.apart(grip, onPart("a", "rightPalm"), "hands/offered", { most: 0.11 }), bodySeen.apart(grip, onPart("b", "leftPalm"), "a goes/land15", { most: 0.11 }), bodySeen.apart(grip, onPart("a", "rightPalm"), "a goes/land15", { least: limbs.metre(0.2) }),
  ];
}

function relay(name: string, things: ReturnType<NonNullable<companyCase.ICompany["things"]>>, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, {
    seconds: START + runWay.lasts({ steps: STEPS }), things: () => things,
    persons: [{ id: "a", at: { x: 0.42, y: 0, z: -LATER * CRUISES[0] - GAP }, moves: true }, { id: "b", moves: true }],
    does: () => [
      ...runner("a", 0), ...runner("b", LATER), ...does(),
      // Neither slows down.
      bodySeen.moved(onPart("a"), "hands/begin", "a goes/land15", { least: limbs.leg(5.377) }, AXES.ahead), bodySeen.moved(onPart("b"), "hands/begin", "a goes/land15", { least: 5 }, AXES.ahead),
    ],
  });
}

/** One runner, who begins some steps later and whose near hand does not swing while it reaches for the other one. */
function runner(person: "a" | "b", later: number): readonly IAutoMovieStagingStatement[] {
  const [id, busy] = [`${person} goes`, person === "a" ? "right" : "left"] as const;
  const from = at(STAGE_START.id, START + later * (CRUISES[1] + CRUISES[2]));
  const free = [otherOf(busy)] as const;
  const [first, ...others] = STEPS.slice(0, STEPS.length - later).map((step, index) =>
    index + 1 + later >= 9 && index + 1 + later <= 13 ? { ...step, swings: free } : step,
  );
  return [
    standsUntil(person, from),
    runWay.runs({ person, id, from, steps: [first!, ...others], by: "scene", heels: false }),
  ];
}

/** A place behind the left hip of the runner ahead. */
function behind(normal: Parameters<typeof bodyWish.turnTo>[0], along: Parameters<typeof bodyWish.turnTo>[1]): IAutoMovieFrameOffset {
  return shifted(onPart("b"), { x: 0.24, y: 0.05, z: -0.33 }, bodyWish.turnTo(normal, along));
}

/** Metres of a step at full speed, and seconds on the ground and in the air. */
const CRUISES = [1.5, 0.14, 0.115] as const;

/** Metres ahead of the begin at which each foot lands. The runner gains speed over five steps. */
const STEPS: runWay.IRun["steps"] = [
  { z: 0.8, stands: 0.2, flies: 0.04 }, { z: 1.8, stands: 0.18, flies: 0.06 }, { z: 3, stands: 0.16, flies: 0.08 }, { z: 4.35, stands: 0.15, flies: 0.1 }, { z: 5.8, stands: 0.14, flies: 0.11 },
  { z: 7.3, stands: 0.14, flies: 0.115 }, { z: 8.8, stands: 0.14, flies: 0.115 }, { z: 10.3, stands: 0.14, flies: 0.115 }, { z: 11.8, stands: 0.14, flies: 0.115 }, { z: 13.3, stands: 0.14, flies: 0.115 },
  { z: 14.8, stands: 0.14, flies: 0.115 }, { z: 16.3, stands: 0.14, flies: 0.115 }, { z: 17.8, stands: 0.14, flies: 0.115 }, { z: 19.3, stands: 0.14, flies: 0.115 }, { z: 20.8, stands: 0.14, flies: 0.115 },
];

/** Steps by which the one ahead begins later, and seconds at which the first one begins. */
const LATER: number = 4;
const START: number = 0.3;

/** Metres from the hips of the one to those of the other at the pass. */
const GAP: number = 0.92;

/** Seconds at which both reach for each other, in the ninth step of the first one, until the hands meet, and for which they stay together. */
const REACHES: number = 3.1;
const ARRIVES: number = 0.55;
const DWELL: number = 0.15;

/** Metres from the middle line of the baton to a palm. */
const BATON: number = 0.02;

const SOME = bounded(15);
const MUCH = bounded(30);
const ALONG: IAutoMovieDirections = { turnX: OPEN, turnY: SOME, turnZ: SOME };
const ABOUT: IAutoMovieDirections = propAct.within(30);
const TOUCHES: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: MUCH, turnY: OPEN, turnZ: MUCH };
