import { AutoMovieArchetypeSeatbeltTongue } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieNumberLength, IAutoMovieStagingBody, IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionVehicleCabin } from "../../../templates/carrier/AutoMovieMotionVehicleCabin";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { jointKept } from "./jointKept";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { inCar } from "./inCar";
import { inHand } from "./inHand";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { goesOn } from "./goesOn";
import { propAct } from "./propAct";
import { softThing } from "./softThing";

/**
 * A driver who buckles up, starts the engine, sounds the horn, signals, sets the brake and
 * steers, in a car that stands.
 *
 * All degrees, metres of travel and seconds are chosen.
 *
 * The webbing of the belt is a cord from the lower anchor through the slot of the tongue and over the guide, behind which the
 * rest of it hangs as on its reel.
 */
export function cabinCases(): readonly IStagedCase[] {
  return [...belts(), ...starts(), honk(), signal(), ...parkingBrakes(), handOverHand(), reverse()];
}

const [LOW, GUIDE, HANGS, BUCKLE] = [onPart("car", "driverSeatbeltLowerAnchor"), onPart("car", "driverSeatbeltAnchor"), onPart("car", "driverSeatbeltTongue"), onPart("car", "driverSeatbeltBuckle")];
const between = (from: IAutoMovieNumberLength["from"], to: IAutoMovieNumberLength["to"], share: number): IAutoMovieNumberLength => ({ type: "length", from, to, share });

/** Metres of the webbing from the lower anchor to the slot and to the guide, while the tongue hangs and while it is latched. The part over the breast is about as long as the way from the guide to the buckle and a sixth of it. */
const DRAWN = {
  hangs: { slot: between(LOW, HANGS, 1), guide: between(LOW, GUIDE, 1) },
  latched: { slot: between(LOW, BUCKLE, 1.1), guide: between(GUIDE, BUCKLE, 1.9) },
} as const;

/** The webbing before the tongue is taken. The first axis of the lower anchor runs back, the second one into the car and the last one up. */
function webbing(tongue: keyof typeof DRAWN): IAutoMovieStagingBody {
  const [length, up] = [1.7, 0.75];
  const down = { x: 0.02, y: -0.01, z: 0.05 } as const;
  return softThing.cord({
    id: "webbing", in: LOW, matter: "seatWebbing", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: length }, sites: { low: 0, slot: 0.3, guide: 0.5 },
    begins: tongue === "hangs"
      ? [[0, { x: 0, y: 0, z: 0 }], [up / length, { x: 0, y: 0, z: up }], [1, down]]
      : [[0, { x: 0, y: 0, z: 0 }], [0.3, { x: -0.1, y: 0.45, z: 0.1 }], [0.6, { x: -0.25, y: 0.2, z: 0.5 }], [0.8, { x: 0, y: 0, z: up }], [1, { ...down, z: 0.4 }]],
  });
}

/** It is fast at the lower anchor and runs through the slot and over the guide, while the act `puts` draws it out or lets it back. */
function runs(from: keyof typeof DRAWN, to: keyof typeof DRAWN): readonly IAutoMovieStagingGroup[] {
  const through = (site: "slot" | "guide", place: IAutoMovieFrameReference): IAutoMovieStagingGroup => propAct.joins(`webbing runs through the ${site}`, STAGE_START, {
    a: onPart("webbing", site), b: place, hold: propAct.ANYHOW, closes: 0.2, cord: { at: { keys: [{ at: at("takes/end"), value: DRAWN[from][site] }, { at: at("puts/contact"), value: DRAWN[to][site] }] } },
  }, null);
  return [propAct.joins("webbing is fast", STAGE_START, { a: onPart("webbing", "low"), b: LOW, hold: propAct.ANYHOW }, null), through("slot", onPart("tongue", "slot")), through("guide", GUIDE)];
}

/** The tongue goes from the guide across the chest into the buckle, and back. */
function belts(): readonly IStagedCase[] {
  const [guide, buckle] = [HANGS, BUCKLE];
  const [slot, tip] = [onPart("tongue", "slot"), onPart("tongue", "tip")];
  // The frames of the tongue agree with those of the guide and of the buckle, so nothing is turned.
  const held = (id: string, a: IAutoMovieFrameReference, b: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference): IAutoMovieStagingGroup =>
    AutoMovieMotionContact.hold({ id, location: here(), from: STAGE_START, a, b, lead: 1, lasts, stance: UNSTATED });
  const across: AutoMovieMotionReach.IThrough.IPlace = { end: tip, target: shifted(onPart("a", "sternum"), { y: 0.12 }), arrives: 0.8, stance: UNSTATED };
  const takes = (arrives: number, fingers: gripOf.IHand["fingers"]): IAutoMovieStagingGroup => {
    const { a, b, ...join } = gripOf({ on: onPart("tongue", "grip"), fingers });
    return AutoMovieMotionHandling.takeFromCarrier({
      id: "takes", location: here(), from: inCar.BEGIN, grip: { ...join, a: b, b: a }, arrives, loads: 0.1, holds: at("puts/leaves"), stance: UNSTATED,
      closes: graspOf({ on: "tongue", digits: ["Thumb", "Index", "Middle"], open: "pinched" }),
    });
  };
  const puts = (place: AutoMovieMotionHandling.IRest, arrives: number): IAutoMovieStagingGroup => AutoMovieMotionHandling.putDownAperture({
    id: "puts", location: here(), from: at("takes/end"), grip: null, place, through: [across], arrives, releases: 0.25, opens: null, returns: goesHome(), stays: null, stance: UNSTATED,
  });
  const passes = promised("the tongue passes before the breastbone", here(), at("puts/way/passes/arrival0"), { type: "distance", from: onPart("a", "sternum"), to: tip, along: AXES.ahead }, { least: 0.03 });
  const belted = (shown: IStagedCase, from: keyof typeof DRAWN, to: keyof typeof DRAWN): IStagedCase => goesOn(shown.name, shown, { seconds: 0, boxes: [webbing(from)], does: () => runs(from, to) });
  return [
    belted(inCar("cabin-belt-fasten", {
      seconds: 4.2, bears: SIDES, things: () => [tongue()],
      does: () => [held("tongue hangs", guide, slot, at("takes/end")), takes(0.8, AXES.back), puts({ a: buckle, b: tip, clear: 0.05 }, 0.75), passes],
    }), "hangs", "latched"),
    belted(inCar("cabin-belt-unfasten", {
      seconds: 4.6, bears: SIDES, things: () => [tongue()],
      does: () => [
        held("tongue is latched", buckle, tip, at("releases/value0")), takes(0.6, AXES.back),
        propAct.shapes("thumb is out", inCar.BEGIN, "left", FINGERS.thumbUp, 0.4, 1.2),
        propAct.drives({
          id: "releases", from: inCar.BEGIN, joint: ["car", "driverSeatbeltRelease"], arrives: 0.75, values: [[0.002, 0.1], [0.002, 0.25], [0, 0.1]], lasts: 0,
          join: { a: worked("driverSeatbeltRelease"), b: facing(onPart("a", "leftThumbPad")), hold: propAct.nearly(40) },
        }),
        propAct.home(at("releases/end"), "left"), puts({ a: guide, b: slot, clear: 0.03 }, 0.8), passes,
      ],
    }), "latched", "hangs"),
  ];
}

/** The right foot holds the brake while the key goes over the run to the starter and springs back, or while a button is held. */
function starts(): readonly IStagedCase[] {
  const brakes = propAct.drives({
    id: "brakes", from: inCar.BEGIN, joint: ["car", "brakePedal"], arrives: 0.4, values: [[0.03, 0.25]], lasts: at("starts/end", 0.3),
    join: { a: worked("brakePedal"), b: facing(onPart("a", "rightToePads")), hold: propAct.nearly(30) },
  });
  const after: IAutoMovieInstantReference = at("brakes/value0");
  return [
    inCar("cabin-start-key", {
      seconds: 4.4, does: () => [
        brakes, ...wheelHeld("left"), propAct.shapes("pinches", after, "right", FINGERS.pinched, 0.5, null),
        // Run, starter, the starter held, and back to run by itself.
        propAct.drives({ id: "starts", from: after, joint: ["car", "ignition"], arrives: 0.6, values: [[50, 0.35], [75, 0.15], [75, 0.7], [50, 0.15]], lasts: 0.1, join: pinched("right", worked("ignition")) }),
        propAct.home(at("starts/end")),
      ],
    }),
    inCar("cabin-start-button", {
      seconds: 3.4, start: "button", does: () => [
        brakes, ...wheelHeld("left"), propAct.shapes("points", after, "right", FINGERS.one, 0.5, null),
        pressed("starts", after, "startButton", "rightIndexTip", 0.6, [[0.003, 0.1], [0.003, 0.35], [0, 0.1]]), propAct.home(at("starts/end")),
      ],
    }),
  ];
}

/** The thumb pushes the pad in the middle of the wheel, which comes back with it. */
function honk(): IStagedCase {
  return inCar("cabin-honk", {
    seconds: 2.2, bears: SIDES, does: () => [
      ...wheelHeld("left"), propAct.shapes("thumb is out", inCar.BEGIN, "right", FINGERS.thumbUp, 0.3, null),
      pressed("honks", inCar.BEGIN, "hornPad", "rightThumbPad", 0.6, [[0.004, 0.08], [0.004, 0.12], [0, 0.08]]), propAct.home(at("honks/end")),
    ],
  });
}

/** The left hand lifts the stalk until it stays. */
function signal(): IStagedCase {
  return inCar("cabin-signal-up", {
    seconds: 2.4, bears: SIDES, does: () => [
      ...wheelHeld("right"), propAct.shapes("pinches", inCar.BEGIN, "left", FINGERS.pinched, 0.4, null),
      propAct.drives({ id: "signals", from: inCar.BEGIN, joint: ["car", "turnSignalStalk"], arrives: 0.6, values: [[-8, 0.2]], lasts: 0.1, join: pinched("left", onPart("car", "turnSignalGrip")) }),
      jointKept("car", "turnSignalStalk", -8, { from: at("signals/end") }), propAct.home(at("signals/end"), "left"),
    ],
  });
}

/** The lever comes up under the hand and stays, and goes down again. */
function parkingBrakes(): readonly IStagedCase[] {
  const pulled = (name: string, [from, to]: readonly [number, number]): IStagedCase => inCar(`cabin-parking-brake-${name}`, {
    seconds: 2.9, bears: SIDES, car: [{ of: "parkingBrake", value: from }], does: () => [
      ...wheelHeld("left"), jointKept("car", "parkingBrake", from, { until: at("pulls/contact") }),
      propAct.drives({
        id: "pulls", from: inCar.BEGIN, joint: ["car", "parkingBrake"], arrives: 0.6, values: [[to, 0.5]], lasts: 0.15,
        join: barGrip.join("right", { on: onPart("car", "parkingBrakeGrip"), radius: 0.016, hold: "firm" }),
      }),
      jointKept("car", "parkingBrake", to, { from: at("pulls/end") }), propAct.home(at("pulls/end")),
    ],
  });
  return [pulled("on", [0, 25]), pulled("off", [25, 0])];
}

/** Two thirds of a turn to the left. Each hand lets go below and takes the rim again above, and the foot brakes meanwhile. */
function handOverHand(): IStagedCase {
  const rim = (side: AutoMovieBodySide, on: IAutoMovieFrameReference, turn: number, span: Parameters<typeof barGrip.touch>[2]) => barGrip.touch(side, { on, radius: RIM, turn }, span);
  return inCar("cabin-steer-hand-over-hand", {
    seconds: 4, does: () => [
      propAct.shapes("left closes", inCar.BEGIN, "left", FINGERS.gripped, 0.7, null), propAct.shapes("right closes", inCar.BEGIN, "right", FINGERS.gripped, 0.7, null),
      AutoMovieMotionVehicleCabin.operate({
        id: "steers", location: here(), from: inCar.BEGIN, bearings: [], returns: [],
        goes: {
          balanced: [], beats: [beat("held", 0.6), beat("crossed", 0.8), beat("caught", 0.4), beat("pulled", 0.5), beat("round", 0.5)],
          contacts: [
            rim("left", onPart("car", "leftSteeringGrip"), 180, { from: "held", to: "crossed", sets: "begin" }), rim("right", onPart("car", "rightSteeringGrip"), 0, { from: "held", to: "pulled", sets: "begin" }),
            // Each new place is over the middle of the wheel when the hand comes to it.
            rim("left", onRim(90), 180, { from: "caught", to: null, sets: "crossed" }), rim("right", onRim(-30), 180, { from: "round", to: null, sets: "pulled" }),
            { a: worked("brakePedal"), b: onPart("a", "rightToePads"), hold: propAct.nearly(30), from: "held", to: null, sets: "begin" },
          ],
        },
        drives: [
          { coordinate: { body: "car", of: "wheel" }, pace: { type: "keyed" }, values: [{ beat: "held", value: 0 }, { beat: "crossed", value: 120 }, { beat: "caught", value: 180 }, { beat: "pulled", value: 240 }, { beat: "round", value: 240 }] },
          { coordinate: { body: "car", of: "brakePedal" }, pace: { type: "eased" }, values: [{ beat: "held", value: 0 }, { beat: "crossed", value: 0.02 }, { beat: "pulled", value: 0.02 }, { beat: "round", value: 0 }] },
        ],
        // Into the turn, and no longer once it is done.
        aims: [{ from: "begin", to: "round", frame: onPart("a", "head"), axis: AXES.ahead, toward: worldAt({ x: 5, y: 1.1, z: 8 }), within: 10, arrives: 0.6 }],
      }),
    ],
  });
}

/** One hand on top of the wheel and one on the back of the seat beside, the trunk turned to look back. */
function reverse(): IStagedCase {
  const back = { "spine.twist": -20, "chest.twist": -25, "neck.twist": -35 } as const;
  const ahead = { "spine.twist": 0, "chest.twist": 0, "neck.twist": 0 } as const;
  return inCar("cabin-reverse", {
    seconds: 5.4, bears: SIDES, does: () => [
      playRows("looks back", 0.3, [[0, ahead], [1, back], [3, back], [1, ahead]]), propAct.shapes("left closes", inCar.BEGIN, "left", FINGERS.gripped, 0.8, null),
      AutoMovieMotionVehicleCabin.operate({
        id: "backs", location: here(), from: inCar.BEGIN, bearings: [], returns: [goesHome({ arrives: 0.8 })],
        goes: {
          balanced: [], beats: [beat("backing", 1), beat("turned", 1.6), beat("straight", 1.4)],
          contacts: [
            barGrip.touch("left", { on: onPart("car", "topSteeringGrip"), radius: RIM }, { from: "backing", to: null, sets: "begin" }),
            { a: onPart("car", "passengerSeatBackTop"), b: onPart("a", "rightPalm"), hold: propAct.nearly(40), from: "backing", to: "straight", sets: "begin" },
          ],
        },
        drives: [{ coordinate: { body: "car", of: "wheel" }, pace: { type: "eased" }, values: [{ beat: "backing", value: 0 }, { beat: "turned", value: 25 }, { beat: "straight", value: 0 }] }],
        aims: [],
      }),
      promised("the face looks over the shoulder", here(), during(at("backs/way/goes/backing"), at("backs/way/goes/turned")), { type: "angle", a: { type: "world" }, axisA: AXES.back, b: onPart("a", "head"), axisB: AXES.ahead }, { most: 110 }),
    ],
  });
}

/** A hand closes on its side of the wheel and stays there. */
function wheelHeld(side: AutoMovieBodySide): readonly IAutoMovieStagingGroup[] {
  return [
    propAct.shapes(`${side} closes`, inCar.BEGIN, side, FINGERS.gripped, 0.6, null),
    AutoMovieMotionContact.hold({
      ...barGrip.join(side, { on: onPart("car", `${side}SteeringGrip`), radius: RIM, turn: side === "left" ? 180 : 0 }), id: `${side} hand holds the wheel`, location: here(), from: inCar.BEGIN, arrives: 0.6, lasts: null, stance: UNSTATED,
    }),
  ];
}

/** A place on the rim, so many degrees from the left grip on the way that the left hand goes down. Its +X runs along the rim. */
function onRim(degrees: number): IAutoMovieFrameReference {
  return shifted(shifted(onPart("car", "wheel"), undefined, turnedBy("y", degrees)), { x: 0.185 }, turnedBy("y", -90));
}

/** The pads round something that sticks out toward the driver, with the back of the hand up. */
function pinched(side: AutoMovieBodySide, on: IAutoMovieFrameReference): IAutoMovieMotionJoin {
  const { a, b, ...join } = gripOf({ side, on, out: AXES.ahead, fingers: AXES.down });
  return { ...join, a: b, b: a };
}

function pressed(id: string, from: IAutoMovieInstantReference, button: string, end: string, arrives: number, values: propAct.IDrives["values"]): IAutoMovieStagingGroup {
  return propAct.drives({ id, from, joint: ["car", button], arrives, values, lasts: 0, join: { a: worked(button), b: facing(onPart("a", end)), hold: propAct.nearly(40) } });
}

/** The place on a control, whose own name is that of the part that moves. */
function worked(control: string): IAutoMovieFrameReference {
  return onPart("car", `${control}#contact`);
}

/** The tongue of the belt. What holds it places it. */
function tongue(): IPlacedModel {
  return inHand.placed(placeModel({ declaration: AutoMovieArchetypeSeatbeltTongue.create({ location: here(), id: "tongue", ...AutoMovieArchetypeSeatbeltTongue.REFERENCE }, 1), at: { x: 0, y: 0, z: 0 } }));
}

/** Metres from the middle line of the rim to its surface. */
const RIM: number = 0.015;
