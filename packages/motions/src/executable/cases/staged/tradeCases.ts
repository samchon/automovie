import type { AutoMovieHumanSide, IAutoMovieFrameReference } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { fightAct } from "./fightAct";
import { limbs } from "./limbs";
import { tilted } from "../../../internal/whole-body/tilted";

type ITurn = AutoMovieMotionStriking.IExchange.ITurn;
type IAnswer = ITurn["answers"][number];

/**
 * Two persons trade blows from where they stand: a jab that is slipped, a cross that is parried, and
 * the counter of the other person against a raised guard.
 *
 * All places, seconds and speeds are chosen.
 */
export function tradeCases(): readonly IStagedCase[] {
  return [companyCase("strike-trade", {
    seconds: 0.8 + 3.2, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 1 }, facing: 180 }],
    // The parried cross and the counter are stopped before their targets.
    misses: ["trade/blow1/hits/way/arrives", "trade/blow2/hits/way/arrives"],
    does: () => [
      ...fightAct.guards({ arrives: 0.4, lasts: { left: at("trade/set0"), right: at("trade/set1") } }), ...fightAct.guards({ person: "b", arrives: 0.4, lasts: { left: at("trade/answer1x0/read"), right: at("trade/set2") } }),
      AutoMovieMotionStriking.exchange({
        id: "trade", location: here(), from: at(STAGE_START.id, 0.8), blows: [
          { when: 0, blow: strikes("a", "left", "chin", 5), answers: [slips()] },
          { when: 0.25, blow: strikes("a", "right", "chin", null), answers: [parries()] },
          { when: 0.2, blow: strikes("b", "right", "chin", null), answers: [covers()] },
        ],
      }),
      seen.apart(fightAct.knuckles("left"), onPart("b", "chin"), "trade/contact0", { least: limbs.metre(0.06, "b") }), seen.apart(onPart("b", "leftPalm"), onPart("b", "chin"), "trade/answer1x0/arrival", { most: limbs.metre(0.34, "b") }),
      seen.apart(onPart("a", "leftHandBack"), onPart("a", "leftCheek"), "trade/answer2x0/arrival", { most: limbs.arm(0.103) }),
    ],
  })];
}

/** A straight blow. Where nobody states its speed, something in its way may stop it. */
function strikes(person: "a" | "b", side: AutoMovieHumanSide, on: string, speed: number | null): ITurn["blow"] {
  const [other, ahead] = person === "a" ? ["b", 1] : ["a", -1];
  // Where the partner would be without the exchange.
  const target: IAutoMovieFrameReference = { type: "base", frame: onPart(other, on), without: ["trade"] };
  return {
    end: fightAct.knuckles(side, person), target: fightAct.placeOf(target), speed: speed === null ? null : { along: ahead === 1 ? AXES.ahead : AXES.back, value: speed, tolerance: 0.1 * speed },
    windup: { type: "place", turn: { x: 0, y: -0.06, z: -0.45 * ahead } }, between: { a: { bodies: [person] }, b: { bodies: [other] } }, law: { type: "solid" }, preparation: 0.25, delivery: 0.15, finish: 0.2,
    grips: [], holds: null, goes: null, raises: [], returns: [fightAct.raised(side, { person })], bearings: [], balanced: [], root: null, named: [], free: [],
  };
}

/** The head leaves the line to its left. */
function slips(): IAnswer {
  const head: IAutoMovieFrameReference = onPart("b", "head");
  const stood: IAutoMovieFrameReference = held(head, STAGE_START);
  return {
    reads: 0.12, goes: null, arrives: 0.2, lasts: 0.1, stance: UNSTATED,
    answers: [{ end: head, target: { type: "offset", from: stood, by: { position: { x: 0.2, y: -0.06, z: 0.06 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, stance: UNSTATED }], returns: [{ end: head, target: stood, arrives: 0.3, stance: UNSTATED }],
  };
}

/** A flat hand before the chin. */
function parries(): IAnswer {
  return {
    reads: 0.1, goes: null, arrives: 0.2, lasts: 0.1, stance: UNSTATED, returns: [fightAct.raised("left", { person: "b" })],
    answers: [{ end: onPart("b", "leftPalm"), hold: tilted(35), stance: UNSTATED, target: { type: "offset", from: onPart("b", "chest"), by: { position: { x: -0.02, y: 0.3, z: 0.34 }, rotation: bodyWish.turnTo({ x: -0.3, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }) } } }],
  };
}

/** The back of the left hand at the own cheek. */
function covers(): IAnswer {
  return {
    reads: 0.1, goes: null, arrives: 0.2, lasts: 0.1, stance: UNSTATED, returns: [fightAct.raised("left")],
    answers: [{ end: onPart("a", "leftHandBack"), stance: UNSTATED, target: facing(onPart("a", "leftCheek")), hold: tilted(50) }],
  };
}
