import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExchange } from "../../../templates/interaction/handling/AutoMovieMotionExchange";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { limbs } from "./limbs";
import { palmsMeet } from "./palmsMeet";
import { promised } from "./promised";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";

type IName = IStagedCase.PersonName;

/**
 * Handshakes of persons of several builds, with one hand or the other, some pumps, one or none,
 * and an offer that nobody takes, and a bottle that is handed over, held back or declined.
 *
 * All places, metres and seconds are chosen. The clasp says where the hands meet, so nobody has to
 * know how far the shorter arm reaches.
 */
export function exchangeCases(): readonly IStagedCase[] {
  return [
    ...PAIRS.map(([one, other]) => shaken(`${one}-${other}`, { one, other })),
    shaken("alike", {}), shaken("three-pumps", { pumps: 3 }), shaken("one-pump-down", { pumps: 1, seconds: 0.7, amplitude: 0.04 }), shaken("left-handed", { side: "left" }), shaken("no-pump", { pumps: 0 }), refused(),
    handed("f-small-m-tall", { one: "f-small", other: "m-tall" }), handed("alike", {}), handed("bowed", { bows: true }), handed("withdrawn", { answer: "stops" }), handed("declined", { answer: "declines" }),
  ];
}

/** Two persons who face each other clasp hands, shake them and let go. */
function shaken(name: string, { one, other, side = "right", pumps = 2, seconds = PUMP, amplitude = 0.03 }: {
  readonly one?: IName | undefined; readonly other?: IName | undefined; readonly side?: AutoMovieBodySide; readonly pumps?: number; readonly seconds?: number; readonly amplitude?: number;
}): IStagedCase {
  const palms = (["a", "b"] as const).map((person) => onPart(person, `${side}Palm`));
  return companyCase(`exchange-handshake-${name}`, {
    seconds: 0.4 + 0.45 + 0.15 + pumps * seconds + 0.4 + 0.45 + 0.3, persons: facingEachOther(one, other),
    does: () => [
      AutoMovieMotionExchange.handshake({
        id: "shakes", location: here(), from: at(STAGE_START.id, 0.4), offers: null, arrives: 0.45, receives: UNSTATED, bearings: [], balanced: [],
        answer: {
          type: "shakes", clasp: palmsMeet(palms[0]!, palms[1]!), loads: 0.15, dwell: 0.4,
          closes: [graspOf({ person: "a", side, on: "b", open: "flat" }), graspOf({ person: "b", side, on: "a", open: "flat" })],
          shake: pumps === 0 ? null : { frames: [palms[0]!, palms[1]!], along: AXES.down, amplitude, period: seconds, lasts: pumps * seconds, ramp: 0.1 },
        },
        returns: [goesHome({ person: "a", side, arrives: 0.45 }), goesHome({ person: "b", side, arrives: 0.45 })],
      }),
      promised("the hands meet between the hips and the chins", here(), at("shakes/contact"), { type: "distance", from: onPart("a"), to: palms[0]!, along: AXES.up }, { least: limbs.metre(-0.1), most: limbs.metre(0.45) }),
    ],
  });
}

/** The hand is held out, and nobody takes it. */
function refused(): IStagedCase {
  return companyCase("exchange-handshake-offer-refused", {
    seconds: 2.6, persons: facingEachOther(),
    does: () => [
      AutoMovieMotionExchange.handshake({
        id: "shakes", location: here(), from: at(STAGE_START.id, 0.4), arrives: 0.45, answer: { type: "refuses", dwell: 1 }, receives: UNSTATED, bearings: [], balanced: [],
        offers: { end: onPart("a", "rightPalm"), target: gripOf({ on: worldAt({ x: -0.03, y: 1, z: 0.42 }), out: AXES.right, fingers: AXES.ahead }).b, arrives: 0.45, hold: tilted(15), stance: UNSTATED },
        returns: [goesHome({ arrives: 0.45 })],
      }),
      promised("the partner does not answer", here(), at("shakes/leaves"), { type: "distance", from: held(onPart("b", "rightPalm"), STAGE_START), to: onPart("b", "rightPalm") }, { most: 0.05 }),
    ],
  });
}

/** One person takes a bottle by its lower part and holds it out to the other one, who takes the upper part or not. */
function handed(name: string, { one, other, answer = "takes", bows = false }: {
  readonly one?: IName; readonly other?: IName; readonly answer?: AutoMovieMotionExchange.IHandOver["answer"]["type"]; readonly bows?: boolean;
}): IStagedCase {
  const place: IAutoMovieVector3 = { x: -0.12, y: 0.9, z: 0.3 };
  const bottle = onPart("bottle");
  const low = gripOf({ on: bottle, at: { x: 0, y: LOW, z: 0 }, out: AXES.right, fingers: AXES.ahead, before: ROUND });
  const high = gripOf({ person: "b", on: bottle, at: { x: 0, y: HIGH, z: 0 }, out: AXES.left, fingers: AXES.back, before: ROUND });
  const chest = held(onPart("a", "chest"), STAGE_START);
  const takes = (): IAutoMovieStagingGroup => AutoMovieMotionHandling.pickUp({
    id: "picks", location: here(), from: BEGIN, support: { a: tableAt.spot(), b: facing(bottle), clear: 0.05 }, grip: low, arrives: 0.45, loads: 0.15,
    closes: graspOf({ on: "bottle" }), holds: answer === "takes" ? at("hands/leaves") : null, carry: null, stays: null, stance: UNSTATED,
  });
  const answers = (): AutoMovieMotionExchange.IHandOver["answer"] => {
    switch (answer) {
      case "takes": return { type: "takes", grip: high, closes: graspOf({ person: "b", on: "bottle" }), opens: { bends: digitBends("a", "right", "cupped"), arrives: 0.25 }, holds: null };
      // The partner's palm comes near and does not take it.
      case "stops": return { type: "stops", place: { end: onPart("b", "rightPalm"), target: shifted(high.b, { y: -0.12 }), hold: tilted(20), stance: UNSTATED } };
      case "declines": return { type: "declines" };
    }
  };
  return companyCase(`exchange-handover-${name}`, {
    seconds: 3.4, persons: facingEachOther(one, other), tables: [tableAt(place, { x: 0.12, z: 0.08, kind: "counter" })],
    things: () => [placeModel({ declaration: AutoMovieArchetypeDrinkware.create({ location: here(), id: "bottle", kind: "waterBottle", height: 0.19, diameter: 0.07, mass: 0.42 }, 1), at: place })],
    does: () => [
      takes(),
      AutoMovieMotionExchange.handOver({
        id: "hands", location: here(), from: at("picks/lifts"), grip: null, answer: answers(), receives: UNSTATED, dwell: 0.4, bearings: [], balanced: [],
        offers: {
          ...comesTo(bottle, worldAt({ x: -0.03, y: 0.98, z: 0.42 }), 0.7),
          stance: bows ? { ...UNSTATED, named: [{ frame: onPart("a", "chest"), in: chest, place: { z: 0.1 }, spread: { distance: 0.02, angle: 10 } }] } : UNSTATED,
        },
        returns: answer === "takes" ? [goesHome({ arrives: 0.6 })] : [comesTo(bottle, worldAt({ x: -0.15, y: 1, z: 0.3 }), 0.6)],
      }),
      ...(answer === "takes" ? [] : [promised("the giver keeps it", here(), at("hands/end"), { type: "distance", from: onPart("a", "rightPalm"), to: shifted(bottle, { y: LOW }) }, { most: 0.05 })]),
      ...(bows ? [promised("the giver bows", here(), at("hands/offered"), { type: "distance", from: chest, to: onPart("a", "chest"), along: AXES.ahead }, { least: limbs.metre(0.05) })] : []),
    ],
  });
}

/** Whoever is not named is whom the case is played with. */
function facingEachOther(one?: IName, other?: IName): readonly companyCase.IPerson[] {
  const named = (person: IName | undefined) => (person === undefined ? {} : { person });
  return [{ id: "a", ...named(one) }, { id: "b", ...named(other), at: { x: 0, y: 0, z: 0.84 }, facing: 180 }];
}

const PAIRS: readonly (readonly [one: IName, other: IName])[] = [
  ["m-tall", "f-small"], ["f-small", "f-small"], ["m-large", "f-small"], ["m-long-armed", "m-short-armed"], ["m-broad", "m-narrow"],
];

/** Seconds of one pump, chosen near 2.4 a second. */
const PUMP: number = 0.41;

/** Metres up the bottle to each hand, and from a palm to the middle line of it. */
const LOW: number = 0.05;
const HIGH: number = 0.14;
const ROUND = { y: 0.035 } as const;
