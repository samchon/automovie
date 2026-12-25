import { AutoMovieArchetypeElevator, AutoMovieArchetypeMovingWalkway, AutoMovieArchetypeRailCarriage, AutoMovieArchetypeTransitBus } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { outOf } from "../../../internal/whole-body/outOf";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { goesWay } from "./goesWay";
import { handHangs } from "./handHangs";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { withJoints } from "./withJoints";

/**
 * Passengers who board a bus, a train and a lift, stand in a bus that brakes and step onto a moving
 * walkway.
 *
 * All places, degrees and seconds are chosen.
 * The straps of the bus hang by their weight, so they swing with it and with the hand that holds one.
 */
export function transitCases(): readonly IStagedCase[] {
  return [bus(), train(), lift(), standing(), movingFloor()];
}

/** Up through the front door by the rail, the palm on the reader, and round to the back along the aisle. */
function bus(): IStagedCase {
  const way = {
    seconds: 0.65,
    steps: [
      { side: "right", to: inBus(-1.05, 5.15, 90), lift: 0.25 }, { side: "left", to: inBus(-0.72, 4.95, 90), lift: 0.25 }, { side: "right", to: inBus(-0.72, 5.15, 90) },
      { side: "left", to: inBus(-0.3, 4.85, 135), waits: 1.1 }, { side: "right", to: inBus(0.1, 4.6, 180) }, { side: "left", to: inBus(-0.1, 4.15, 180) }, { side: "right", to: inBus(0.1, 4.15, 180) },
    ],
  } as const satisfies Pick<stepsTo.IWay, "seconds" | "steps">;
  return companyCase("transit-board-bus", {
    seconds: 0.3 + stepsTo.lasts(way) + 0.7, persons: [{ id: "a", moves: true }],
    // The side of the kerb faces the passenger, with the edge of the front doorway 45 cm ahead.
    things: () => [withJoints(placeModel({ declaration: transitBus(), at: { x: 5.05, y: 0, z: 1.745 }, facing: -90, fixed: true }), [{ of: "frontDoor", value: 0.45 }])],
    does: () => [
      standsUntil("a", at("boards/begin")), jointKept("bus", "frontDoor", 0.45), stepsTo({ id: "boards", from: BEGIN, ...way }),
      AutoMovieMotionContact.hold({
        ...barGrip.join("left", { on: onPart("bus", "frontGrabRail"), radius: POLE, turn: 180 }), id: "holds the rail", location: here(), from: BEGIN, arrives: at("boards/land1"), lasts: at("boards/land3"), stance: UNSTATED,
      }),
      propAct.passes("left hand hangs", at("holds the rail/end"), [handHangs("left")]),
      propAct.presses("pays", at("boards/land3"), "rightPalm", [[onPart("bus", "fareReader"), 0.6, 0.3]]), propAct.passes("right hand hangs", at("pays/end"), [handHangs("right")]),
    ],
  });
}

/** One look down, one foot over the gap, and in. The gap runs from 42 to 50 cm ahead. */
function train(): IStagedCase {
  const way = {
    seconds: 0.6, ground: onPart("platform", "platform"),
    steps: [
      { side: "left", to: floorOf("platform", 0.1, 0.26) }, { side: "right", to: floorOf("carriage", -0.1, 0.75), lift: 0.08 },
      { side: "left", to: floorOf("carriage", 0.1, 1.2), lift: 0.08 }, { side: "right", to: floorOf("carriage", -0.1, 1.2) },
    ],
  } as const satisfies Pick<stepsTo.IWay, "seconds" | "ground" | "steps">;
  const place = { at: { x: 0, y: -AutoMovieArchetypeRailCarriage.REFERENCE.floor, z: 2.095 }, facing: 90, fixed: true } as const;
  const shown: IStagedCase = companyCase("transit-board-train", {
    seconds: 0.3 + stepsTo.lasts(way) + 0.5, persons: [{ id: "a", moves: true }],
    things: () => [
      withJoints(placeModel({ declaration: AutoMovieArchetypeRailCarriage.create({ location: here(), id: "carriage", seatHeight: 0.45 }), ...place }), [{ of: "door", value: 0.6 }]),
      placeModel({ declaration: AutoMovieArchetypeRailCarriage.createPlatform({ location: here(), id: "platform" }), ...place }),
    ],
    does: () => [
      stepsTo({ id: "boards", from: BEGIN, ...way }), jointKept("carriage", "door", 0.6),
      // Who stands before the first step stands on the platform.
      AutoMovieMotionContact.bear({
        id: "a waits", location: here(), from: STAGE_START, lasts: at("boards/begin"), balanced: ["a"], pose: UNSTATED,
        ends: [stands("left"), stands("right")],
      }),
      AutoMovieMotionReach.look({
        id: "looks at the gap", location: here(), from: STAGE_START, frame: onPart("a", "head"), axis: AXES.ahead, toward: worldAt({ x: 0, y: 0, z: 0.46 }), within: 40, arrives: 0.5, lasts: at("boards/land2"),
      }),
    ],
  });
  return {
    name: shown.name,
    // The platform bears the passenger, and the gap is open down to the rails.
    stage: (person) => {
      const { bodies, ...stage } = shown.stage(person);
      return { ...stage, bodies: bodies.filter((body) => body !== GROUND) };
    },
  };
}

/** The call button, the doors, six steps in and about, and the third floor. */
function lift(): IStagedCase {
  const way = {
    seconds: 0.65,
    steps: [
      { side: "right", to: worldAt({ x: -0.1, y: 0, z: 0.45 }) }, { side: "left", to: floorOf("lift", 0.1, 0.95) }, { side: "right", to: floorOf("lift", -0.22, 1.25, -90) },
      { side: "left", to: floorOf("lift", -0.3, 1.47, -90) }, { side: "right", to: floorOf("lift", -0.25, 1.35, 180) }, { side: "left", to: floorOf("lift", -0.45, 1.35, 180) },
    ],
  } as const satisfies Pick<stepsTo.IWay, "seconds" | "steps">;
  const pressed = (id: string, from: IAutoMovieInstantReference, side: AutoMovieBodySide, button: string): readonly IAutoMovieStagingGroup[] => [
    propAct.shapes(`${side} index points`, from, side, FINGERS.one, 0.5, 0.8), jointKept("lift", button, 0, { until: at(`${id}/contact`) }),
    propAct.drives({ id, from, joint: ["lift", button], arrives: 0.8, values: [[0.003, 0.1], [0.003, 0.15], [0, 0.1]], lasts: 0, join: { a: onPart("lift", `${button}#contact`), b: facing(onPart("a", `${side}IndexTip`)), hold: propAct.nearly(40) } }),
    propAct.passes(`${side} hand hangs`, at(`${id}/end`), [handHangs(side, 0.6)]),
  ];
  const leaves = (value: number) => [{ of: "leftDoor", value }, { of: "rightDoor", value }] as const;
  return companyCase("transit-ride-lift", {
    seconds: 4.2 + stepsTo.lasts(way) + 2.2, persons: [{ id: "a", moves: true }],
    things: () => [placeModel({
      at: { x: 0, y: 0, z: 0.7 }, facing: 180, fixed: true,
      declaration: AutoMovieArchetypeElevator.create({
        location: here(), id: "lift", wall: 0.05, leaf: 0.03, mass: 900, width: 2.03, depth: 1.37, returnDepth: 1.295, door: 1.05, callHeight: 1.05,
        car: "2200", doorway: "2100", panel: { floors: 5, lowest: 1, pitch: 0.07, button: 0.035, travel: 0.003 },
      }),
    })],
    does: () => [
      standsUntil("a", at("enters/begin")), ...pressed("calls", BEGIN, "right", "call"), stepsTo({ id: "enters", from: at("doors/key2"), ...way }),
      AutoMovieMotionPosture.play({
        id: "doors", location: here(), from: STAGE_START, body: "lift", pace: { type: "keyed" },
        keys: [{ when: 0, values: leaves(0) }, { when: at("calls/end", 0.8), values: leaves(0) }, { when: 1.6, values: leaves(0.525) }, { when: at("enters/end"), values: leaves(0.525) }, { when: 1.6, values: leaves(0) }],
      }),
      jointKept("lift", "leftDoor", 0, { from: at("doors/end") }), jointKept("lift", "rightDoor", 0, { from: at("doors/end") }),
      ...pressed("chooses", at("enters/end"), "left", "floorButton3"),
      // The passenger faces the door they came in by, so the right foot is where the left one was on the way in.
      promised("the passenger has turned about", here(), at("enters/end"), { type: "distance", from: onPart("a", "leftSole"), to: onPart("a", "rightSole"), along: AXES.left }, { least: limbs.metre(0.15) }),
    ],
  });
}

/** One hand in a strap and one foot ahead. The bus rolls evenly and then stops hard. */
function standing(): IStagedCase {
  const rests = (side: AutoMovieBodySide): IAutoMovieFrameReference => inBus(0.06 + (0.09 * outOf(side)), 0.95, 0);
  const way = { seconds: 0.55, rests, ground: onPart("bus", "aisle"), steps: [{ side: "left", to: inBus(0.24, 1.2, 0) }, { side: "right", to: inBus(-0.12, 0.8, -15) }] } as const satisfies Omit<stepsTo.IWay, "id" | "from">;
  const along = (seconds: number, z: number, speed: number): goesWay.IMark => ({ at: seconds, place: { x: 0, y: 0, z }, speed });
  return companyCase("transit-stand-in-bus", {
    seconds: 4.6, persons: [],
    things: (person) => {
      const rider: IPlacedModel = placePerson({ id: "a", person, at: { x: 0.06, y: 0, z: 0.95 } });
      return [inHand.placed(placeModel({ declaration: transitBus(), at: { x: 0, y: 0, z: 0 } })), { ...rider, body: { ...rider.body, start: { ...rider.body.start!, in: onPart("bus", "aisle") } } }];
    },
    does: () => [
      goesWay("bus", { type: "world" }, [along(0, 0, 2.4), along(1.75, 4.2, 2.4), along(2.95, 5.64, 0), along(4.6, 5.64, 0)]),
      stepsTo({ id: "stands", from: STAGE_START, ...way }),
      { type: "release", id: "straps swing", location: here(), during: during(STAGE_START, null), body: "bus", joints: Array.from({ length: STRAPS }, (_, index) => `strapPendulum${index + 1}`) },
      AutoMovieMotionContact.hold({ ...barGrip.join("left", { on: onPart("bus", "strapHandle4"), radius: 0.011 }), id: "holds the strap", location: here(), from: STAGE_START, arrives: 0.8, lasts: at(STAGE_START.id, 3.9), stance: UNSTATED }),
      propAct.passes("left hand hangs", at("holds the strap/end"), [handHangs("left", 0.6)]),
    ],
  });
}

/** Two steps from the landing over the comb onto a pallet of a walkway that runs ahead, and the person goes on with it. */
function movingFloor(): IStagedCase {
  const [seconds, speed]: readonly [number, number] = [3.2, 0.5];
  // The pallet is still below as the case begins, and just past the comb as the first foot lands.
  const run = (when: number) => [{ of: "run", value: speed * when - 0.6, rate: speed }] as const;
  const pallet = (x: number): IAutoMovieFrameReference => shifted(onPart("walkway", "pallet1"), { x });
  return companyCase("transit-step-onto-moving-walkway", {
    seconds, persons: [{ id: "a", at: { x: 0, y: 0, z: -0.15 }, moves: true }],
    things: () => [withJoints(placeModel({
      declaration: AutoMovieArchetypeMovingWalkway.create({ location: here(), id: "walkway", length: 10, width: 1, handrail: 0.9, plate: 0.05, landing: 1, railDiameter: 0.08, railOffset: 0.1, mass: 2500 }), at: { x: 0, y: 0, z: 0 }, fixed: true,
    }), [{ of: "run", value: run(0)[0].value }])],
    does: () => [
      standsUntil("a", at("steps on/begin")), stepsTo({ id: "steps on", from: BEGIN, seconds: 0.5, steps: [{ side: "right", to: pallet(-0.1), lift: 0.08 }, { side: "left", to: pallet(0.1), lift: 0.08 }] }),
      AutoMovieMotionPosture.play({ id: "band runs", location: here(), from: STAGE_START, body: "walkway", pace: { type: "keyed" }, keys: [{ when: 0, values: run(0) }, { when: seconds, values: run(seconds) }] }),
      promised("the person goes along", here(), at(STAGE_START.id, seconds), { type: "distance", from: held(onPart("a"), at("steps on/end")), to: onPart("a"), along: AXES.ahead }, { least: 0.5 }),
    ],
  });
}

function transitBus() {
  return AutoMovieArchetypeTransitBus.create({ location: here(), id: "bus", aisleWidth: 0.86, fareReader: true, standingFittings: { straps: STRAPS } });
}

/** A place on the floor of the bus, with the toes so many degrees from its front, positive toward its left. */
function inBus(x: number, z: number, degrees: number): IAutoMovieFrameReference {
  return shifted(onPart("bus", "aisle"), { x, z }, turnedBy("y", degrees));
}

/** The floor of a body below a place in the world, with the toes turned by some degrees from the way ahead. */
function floorOf(body: string, x: number, z: number, degrees: number = 0): IAutoMovieFrameReference {
  return { type: "projected", from: shifted(worldAt({ x, y: 0.1, z }), undefined, turnedBy("y", degrees)), onto: [body] };
}

function stands(side: AutoMovieBodySide): AutoMovieMotionContact.IBear["ends"][number] {
  return { a: facing(held(onPart("a", `${side}Sole`), STAGE_START)), b: onPart("a", `${side}Sole`), hold: {} };
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const STRAPS: number = 6;
/** Radius of the rail beside the door of the bus. */
const POLE: number = 0.01746;
