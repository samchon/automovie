import { AutoMovieArchetypeDrinkware, AutoMovieArchetypeKerb, AutoMovieArchetypePram, AutoMovieArchetypeShoppingTrolley } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPropActs } from "../../../templates/interaction/handling/AutoMovieMotionPropActs";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { gaitOf } from "./gaitOf";
import { goesWay } from "./goesWay";
import { jointKept } from "./jointKept";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { tableAt } from "./tableAt";
import { thingStays } from "./thingStays";
import { upright } from "./upright";

/**
 * A shopping trolley that is steered round a corner and filled from a shelf, and a pram that goes up
 * a kerb and is parked.
 *
 * All places, degrees and seconds are chosen.
 *
 * @todo The forks of the castors wait for contacts that roll. Each one then turns behind its pin as
 *   the trolley goes, which no statement here says.
 */
export function pushedCases(): readonly IStagedCase[] {
  return [bent(), shopped(), climbed(), parked()];
}

/** Straight on and round to the left, with each foot beside the way of the trolley. */
function bent(): IStagedCase {
  const sides: readonly AutoMovieHumanSide[] = Array.from({ length: 11 }, (_, index) => (index % 2 === 0 ? "left" : "right"));
  /** A place behind the bar, where the trolley is when the foot lands. */
  const steps = sides.map((side, index): stepsTo.IStep => ({
    side, to: shifted(held(onPart("trolley"), at(`walks/land${index + 1}`)), { x: side === "left" ? 0.1 : -0.1, z: index < sides.length - 2 ? -0.7 : -TROLLEY_AT }),
  }));
  const way = { seconds: 0.55, steps: [steps[0]!, ...steps.slice(1)] } as const;
  return companyCase("pushed-trolley-bend", {
    seconds: 0.8 + stepsTo.lasts(way) + 0.6, persons: [{ id: "a", moves: true }], things: () => [trolley()],
    does: () => [
      standsUntil("a", at("walks/begin")), thingStays("trolley", at("pushes/contact")), ...rollsOn("trolley", CASTORS),
      AutoMovieMotionPassage.ride({
        id: "pushes", location: here(), from: BEGIN, seats: [handle("left"), handle("right")], arrives: 0.5, lasts: null, balanced: [], pose: UNSTATED, carrier: null,
      }),
      {
        type: "path", id: "trolley goes", location: here(), during: { type: "interval", from: at("walks/begin"), to: at("walks/end") }, pace: { type: "eased" },
        course: {
          type: "route", frame: onPart("trolley"), in: held(onPart("trolley"), STAGE_START), pieces: [{ kind: "straight", length: 1.2 }, { kind: "turn", radius: 1.2, angle: 90 }],
          attitude: { type: "along", axis: AXES.ahead, upright: AXES.up },
        },
      },
      stepsTo({ id: "walks", from: at("pushes/contact"), ...way }),
      // It has come round: its basket is on the left of its bar now, which was behind it.
      promised("the trolley has come round", here(), at("walks/end"), { type: "distance", from: onPart("trolley", "handle"), to: onPart("trolley", "load"), along: AXES.left }, { least: 0.15 }),
    ],
  });
}

/** The left hand puts a bottle from a shelf into the basket while the right one stays on the bar, and both push on. */
function shopped(): IStagedCase {
  const gait = { step: 0.5, seconds: 0.55, steps: 6 } as const;
  const { a, b, ...join } = handle("right");
  return companyCase("pushed-trolley-shelf", {
    seconds: 4 + gaitOf.lasts(gait) + 0.5, persons: [{ id: "a", moves: true }], boxes: [tableAt({ x: 0.75, y: 0.9, z: 0.35 }, { id: "shelf", x: 0.2, z: 0.4 })],
    things: () => [
      trolley(),
      placeModel({
        declaration: AutoMovieArchetypeDrinkware.create({ location: here(), id: "bottle", kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 2 * BOTTLE, neckDiameter: 0.028, neckHeight: 0.03, mass: 0.023 }, 1), at: { x: 0.65, y: 0.9, z: 0.35 },
      }),
    ],
    does: () => [
      standsUntil("a", at("pushes/contact")), thingStays("trolley", at("pushes/contact")), ...rollsOn("trolley", CASTORS),
      AutoMovieMotionContact.rest({ ...join, a, b, id: "keeps the bar", location: here(), from: BEGIN, arrives: 0.5, lasts: at("pushes/contact"), stance: UNSTATED }),
      propAct.takes({
        id: "takes", from: BEGIN, thing: "bottle", grip: swapped(barGrip.join("left", { on: upright(shifted(onPart("bottle"), { y: 0.11 }), "left"), radius: BOTTLE, hold: "firm" })),
        lies: tableAt.spot({ x: -0.1 }, 0, "shelf"), arrives: 0.9, loads: 0.2, closes: { side: "left", digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "rounded" }, holds: at("puts/leaves"),
      }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "bottle", on: shifted(onPart("trolley", "load"), { x: 0.12, z: -0.2 }), arrives: 0.9, returns: null }),
      AutoMovieMotionPropActs.pushPull({
        id: "pushes", location: here(), from: at("puts/end"), handles: [handle("left"), handle("right")], arrives: 0.7, stance: UNSTATED, returns: [], recovers: 0.3,
        work: {
          type: "travels", steps: gaitOf(gait),
          load: {
            pace: { type: "eased" },
            course: { type: "route", frame: onPart("trolley"), in: held(onPart("trolley"), STAGE_START), pieces: [{ kind: "straight", length: (gait.steps - 0.5) * gait.step }], attitude: { type: "along", axis: AXES.ahead, upright: AXES.up } },
          },
        },
      }),
    ],
  });
}

/** The left foot tips the pram by its rear axle. It rolls on, comes down on the kerb and is lifted after. */
function climbed(): IStagedCase {
  const slope: number = (Math.asin(KERB.height / (2 * AXLE)) * 180) / Math.PI;
  return companyCase("pushed-pram-kerb", {
    seconds: 5.8, persons: [{ id: "a", moves: true }],
    things: () => [
      pram(),
      // The back of the kerb is at its origin, and its face looks at the pram.
      placeModel({ declaration: AutoMovieArchetypeKerb.create({ location: here(), id: "kerb", kind: "step", height: KERB.height, depth: 1.2, length: 1.6, mass: 300 }, 1), at: { x: 0, y: 0, z: KERB.face + 1.2 }, facing: 180, fixed: true }),
    ],
    does: () => [
      standsUntil("a", at("climbs/begin")), grips("left", 0.12, 0.6), grips("right", -0.12, 0.6), jointKept("pram", "brake", 0),
      goesWay("pram", { type: "world" }, [
        pitched(0, 0, 0, 0, 0), pitched(1.6, 0, 0, 0, 0), pitched(2.2, 0, 0, 14, 0), pitched(3, 0.5, 0, 14), pitched(3.5, 0.5, 0, slope, 0),
        pitched(4.1, 0.62, KERB.height + 0.03, 0), pitched(4.9, 1.05, KERB.height, 0, 0),
      ]),
      stepsTo({
        id: "climbs", from: at(STAGE_START.id, 0.9), seconds: 0.7,
        steps: [
          // The ball of the foot is on the axle, and the weight stays on the other one.
          { side: "left", to: shifted(onPart("pram", "axleStep"), { z: -0.07 }), waits: 0.15, lift: 0.06, leans: 0.1 },
          { side: "left", to: worldAt({ x: 0.1, y: 0, z: 0.35 }), waits: 0.65 }, { side: "right", to: worldAt({ x: -0.1, y: 0, z: 0.6 }), waits: 0.2 },
          { side: "left", to: worldAt({ x: 0.1, y: 0, z: 0.95 }), waits: 0.6 },
        ],
      }),
      promised("the bar goes down as the front comes up", here(), at(STAGE_START.id, 2.2), { type: "distance", from: held(onPart("pram", "handle"), STAGE_START), to: onPart("pram", "handle"), along: AXES.down }, { least: 0.05 }),
      promised("the whole pram is on the kerb", here(), at(STAGE_START.id, 4.9), { type: "distance", from: held(onPart("pram", "handle"), STAGE_START), to: onPart("pram", "handle"), along: AXES.up }, { least: 0.098, most: 0.102 }),
    ],
  });
}

/** The right foot treads on the pedal of the brake while the left hand keeps the pram. */
function parked(): IStagedCase {
  const sole = (part: string, lasts: IAutoMovieInstantReference | null, balanced: readonly string[]): IAutoMovieStagingGroup => AutoMovieMotionContact.bear({
    id: `${part} foot stands`, location: here(), from: STAGE_START, lasts, balanced, pose: UNSTATED, ends: [bears(`${part}Heel`), bears(`${part}ToePads`)],
  });
  return companyCase("pushed-pram-brake", {
    seconds: 2.8, persons: [{ id: "a", moves: true }], things: () => [pram()],
    does: () => [
      sole("left", null, ["a"]), sole("right", BEGIN, []), thingStays("pram"), grips("left", 0.12, 0.5),
      jointKept("pram", "brake", 0, { until: at("brakes/contact") }),
      propAct.drives({
        id: "brakes", from: BEGIN, joint: ["pram", "brake"], arrives: 0.7, values: [[25, 0.3]], lasts: 0.3, join: { a: onPart("pram", "brakePedal"), b: facing(onPart("a", "rightToePads")), hold: propAct.nearly(35) },
      }),
      jointKept("pram", "brake", 25, { from: at("brakes/end") }),
      AutoMovieMotionContact.rest({ id: "right foot goes home", location: here(), from: at("brakes/end"), a: facing(held(onPart("a", "rightSole"), STAGE_START)), b: onPart("a", "rightSole"), arrives: 0.6, lasts: null, stance: UNSTATED }),
    ],
  });
}

function bears(part: string): IAutoMovieMotionJoin {
  return { a: onPart("ground", "top"), b: onPart("a", part), hold: keptFrom(STAGE_START) };
}

/** A hand comes to the bar of the pram and keeps it to the end. */
function grips(side: AutoMovieHumanSide, x: number, arrives: number): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.hold({ ...barGrip.join(side, { on: onPart("pram", "handle"), radius: 0.015, x }), id: `${side} hand holds the bar`, location: here(), from: BEGIN, arrives, lasts: null, stance: UNSTATED });
}

/** A palm on its half of the bar of the trolley, face to face. */
function handle(side: AutoMovieHumanSide): IAutoMovieMotionJoin {
  const { a, b, ...join } = barGrip.join(side, { on: onPart("trolley", `${side}Handle`), radius: 0.015 });
  return { ...join, a, b: facing(b) };
}

/** The same place with the hand first. */
function swapped({ a, b, ...join }: IAutoMovieMotionJoin): IAutoMovieMotionJoin {
  return { ...join, a: b, b: a };
}

function trolley(): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeShoppingTrolley.create({ location: here(), id: "trolley" }, 1), at: { x: 0, y: 0, z: TROLLEY_AT } });
}

function pram(): IPlacedModel {
  return placeModel({
    declaration: AutoMovieArchetypePram.create({ location: here(), id: "pram", clearance: 0.25, depth: 0.25, floor: 0.04, reach: 0.3, grip: 0.03, brake: { travel: 25, pedalLength: 0.1, pedalWidth: 0.08 } }, 1),
    at: { x: 0, y: 0, z: START + AXLE },
  });
}

/** The pram with its rear axle so far on the way and so high, and its front wheels up by some degrees. */
function pitched(seconds: number, gone: number, up: number, degrees: number, speed?: number): goesWay.IMark {
  const angle: number = (degrees * Math.PI) / 180;
  return {
    at: seconds, turned: turnedBy("x", -degrees), ...(speed === undefined ? {} : { speed }),
    place: { x: 0, y: up + REAR - REAR * Math.cos(angle) + AXLE * Math.sin(angle), z: START + gone + REAR * Math.sin(angle) + AXLE * Math.cos(angle) },
  };
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
/** Metres from the person to the middle of the trolley. */
const TROLLEY_AT: number = 0.85;
const CASTORS: readonly string[] = ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"];
const BOTTLE: number = 0.0325;
/** From the middle of the pram to its axles: what its length leaves of the reach and half the thickness of the bar and of a front wheel. */
const AXLE: number = (36.6 * 0.0254 - 0.3 - 0.03 / 2 - AutoMovieArchetypePram.WHEEL.front) / 2;
const REAR: number = AutoMovieArchetypePram.WHEEL.rear;
const KERB = { height: 0.1, face: 1.6 } as const;
/** Where the rear axle of the pram is at the begin. */
const START: number = 0.635;
