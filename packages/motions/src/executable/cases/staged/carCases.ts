import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionVehicleCabin } from "../../../templates/carrier/AutoMovieMotionVehicleCabin";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { jointKept } from "./jointKept";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { outOf } from "../../../internal/whole-body/outOf";
import { companyCase } from "./companyCase";
import { inCar } from "./inCar";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person who gets into a car that stands, and out of it on either side.
 *
 * All places, degrees and seconds are chosen.
 */
export function carCases(): readonly IStagedCase[] {
  return [getIn(), getOut("driver"), getOut("passenger")];
}

/** Seat first through the open door, then one leg after the other as the body turns ahead. */
function getIn(): IStagedCase {
  const rest = (side: AutoMovieBodySide): IAutoMovieFrameReference => shifted(onPart("car", "driverLeftRest"), { x: side === "left" ? 0 : -0.254, z: -0.1 });
  const waits = (side: AutoMovieBodySide, to: string): readonly IContact[] => FOOT_PARTS.map((part) => ({ a: onPart("ground", "top"), b: onPart("a", `${side}${part}`), hold: keptFrom(STAGE_START), from: "begin", to, sets: null }));
  const lands = (side: AutoMovieBodySide, from: string, sets: string): IContact => ({ a: rest(side), b: onPart("a", `${side}Heel`), hold: propAct.nearly(25), from, to: null, sets });
  return companyCase("car-get-in", {
    seconds: 4.6, persons: [{ id: "a", at: { x: 0.75, y: 0, z: -0.2 }, facing: 90, moves: true }],
    things: () => [inCar.sedan("key", [{ of: "driverDoor", value: 50 }])],
    does: () => [
      jointKept("car", "driverDoor", 50), ducks("gets in/settled"), playRows("bows", 0.3, [[0, trunk(0)], [0.5, trunk(35)], [0.9, trunk(35)], [1.8, trunk(0)]]),
      AutoMovieMotionVehicleCabin.operate({
        id: "gets in", location: here(), from: STAGE_START, bearings: [], returns: [], drives: [], aims: [],
        goes: {
          balanced: [{ bodies: ["a"], from: "begin", to: "bent" }, { bodies: ["a"], from: "sat", to: null }],
          beats: [
            beat("bent", 0.8), beat("sat", 0.9, { root: faces(inCar.cushion(), 90, 0.1) }),
            beat("rightOver", 0.45, { named: [overSill("driver", "right")] }), beat("rightIn", 0.45, { root: faces(inCar.cushion(), 45, 0.05) }),
            beat("leftOver", 0.45, { named: [overSill("driver", "left")] }), beat("leftIn", 0.45, { root: faces(inCar.cushion(), 0) }), beat("settled", 0.4),
          ],
          contacts: [
            { a: inCar.cushion(), b: onPart("a", "seat"), hold: SEATED, from: "sat", to: null, sets: "begin" },
            ...waits("right", "sat"), lands("right", "rightIn", "sat"), ...waits("left", "rightIn"), lands("left", "leftIn", "rightIn"),
          ],
        },
      }),
      promised("the head is inside", here(), at("gets in/end"), { type: "distance", from: onPart("car", "driverAperture"), to: onPart("a", "head"), along: AXES.right }, { least: limbs.metre(0.1) }),
    ],
  });
}

/** The latch, the door, one leg after the other, and up over both feet with a hand on the cushion. The driver shuts the door from outside. */
function getOut(door: "driver" | "passenger"): IStagedCase {
  const [lead, other, out]: readonly [AutoMovieBodySide, AutoMovieBodySide, 1 | -1] = door === "driver" ? ["left", "right", 1] : ["right", "left", -1];
  const shuts: boolean = door === "driver";
  const [seat, latch, hinge] = [`${door}Seat`, `${door}InteriorDoorLatch`, `${door}Door`];
  const inside = (side: AutoMovieBodySide, to: string): readonly IContact[] => FOOT_PARTS.map((part) => ({ a: onPart("car", "driverLeftRest"), b: onPart("a", `${side}${part}`), hold: keptFrom(STAGE_START), from: "begin", to, sets: null }));
  /** The ground beside the seat, metres out of the car and ahead, turned about the vertical. */
  const beside = (x: number, z: number, degrees: number): IAutoMovieFrameReference => ({ type: "projected", from: shifted(onPart("car", seat), { x: out * x, z }, turnedBy("y", degrees)), onto: ["ground"] });
  const stands = (side: AutoMovieBodySide, place: IAutoMovieFrameReference, from: string, sets: string, to: string | null): IContact => ({ a: place, b: onPart("a", `${side}Sole`), hold: LEVEL, from, to, sets });
  const [first, second] = [beside(0.98, -0.12, 90 * out), beside(0.98, 0.12, 90 * out)];
  return inCar(`car-get-out-${door}`, {
    seconds: shuts ? 8.6 : 5.8, side: door, bears: null, does: () => [
      ducks("gets out/risen"), playRows("leans", 0.3, [[0, trunk(0)], [2.1, trunk(0)], [1.05, trunk(20)], [0.6, trunk(40)], [0.6, trunk(35)], [0.5, trunk(0)]]),
      AutoMovieMotionVehicleCabin.operate({
        id: "gets out", location: here(), from: STAGE_START, bearings: [], aims: [],
        // Both arms hang beside the hips again.
        returns: SIDES.map((side, index) => ({ end: onPart("a", `${side}Palm`), target: shifted(onPart("a"), { x: 0.28 * outOf(side), y: -0.05, z: 0.08 }), arrives: index === 0 ? 0.5 : 0, stance: UNSTATED })),
        goes: {
          balanced: [{ bodies: ["a"], from: "begin", to: null }],
          beats: [
            beat("held", 0.9), beat("unlatched", 0.25), beat("pushed", 0.5), beat("opened", 0.4),
            beat("leadOver", 0.35, { named: [overSill(door, lead)] }), beat("leadOut", 0.35, { root: faces(inCar.cushion(door), 45 * out, 0.05 * out) }),
            beat("otherOver", 0.35, { named: [overSill(door, other)] }), beat("otherOut", 0.35, { root: faces(inCar.cushion(door), 80 * out, 0.1 * out) }),
            beat("braced", 0.3), beat("lifted", 0.3), beat("risen", 0.6), beat("upright", 0.5, { root: faces(beside(0.95, 0, 90 * out), 0) }),
            ...(shuts ? [
              beat("leadGoes", 0.3, { named: [raised(beside(1.16, -0.25, 0), lead)] }), beat("leadStepped", 0.3), beat("otherGoes", 0.3, { named: [raised(beside(1.05, -0.12, 0), other)] }),
              beat("stepped", 0.3, { root: faces(beside(1.25, -0.3, 0), 0) }), beat("doorHeld", 0.4), beat("shut", 0.7), beat("latched", 0.15),
            ] : []),
          ],
          contacts: [
            { a: inCar.cushion(door), b: onPart("a", "seat"), hold: SEATED, from: "begin", to: "lifted", sets: null },
            { a: onPart("car", `${latch}#contact`), b: onPart("a", `${lead}IndexTip`), hold: propAct.nearly(50), from: "held", to: "pushed", sets: "begin" },
            { a: shifted(onPart("car", seat), { x: -0.12 * out, z: -0.08 }), b: onPart("a", `${other}Palm`), hold: propAct.nearly(40), from: "braced", to: "lifted", sets: "otherOut" },
            ...inside(lead, "opened"), ...inside(other, "leadOut"),
            stands(lead, first, "leadOut", "opened", shuts ? "upright" : null), stands(other, second, "otherOut", "leadOut", shuts ? "leadStepped" : null),
            ...(shuts ? [
              stands(lead, beside(1.35, -0.3, 0), "leadStepped", "upright", null), stands(other, beside(1.15, -0.3, 0), "stepped", "leadStepped", null),
              barGrip.touch("left", { on: onPart("car", "driverDoorHandle"), radius: 0.01, turn: 180 }, { from: "doorHeld", to: "latched", sets: "upright" }),
            ] : []),
          ],
        },
        drives: [
          { coordinate: { body: "car", of: latch }, pace: { type: "eased" }, values: [{ beat: "held", value: 0 }, { beat: "unlatched", value: 0.02 }, { beat: "pushed", value: 0 }] },
          {
            coordinate: { body: "car", of: hinge }, pace: { type: "eased" },
            values: [{ beat: "unlatched", value: 0 }, { beat: "pushed", value: 40 }, { beat: "opened", value: 60 }, { beat: "upright", value: 60 }, ...(shuts ? [{ beat: "doorHeld", value: 60 }, { beat: "shut", value: 0 }, { beat: "latched", value: 0 }] : [])],
          },
        ],
      }),
      ...(shuts ? [] : [jointKept("car", hinge, 60, { from: at("gets out/way/goes/upright") })]),
      // No contact says how far both legs are stretched.
      straight(at("gets out/way/goes/lifted"), at("gets out/way/goes/upright")),
      promised("the breastbone comes up", here(), at("gets out/way/goes/upright"), { type: "distance", from: held(onPart("a", "sternum"), STAGE_START), to: onPart("a", "sternum"), along: AXES.up }, { least: limbs.metre(0.3) }),
      promised("the body is out of the car", here(), at("gets out/way/goes/upright"), { type: "distance", from: onPart("car", seat), to: onPart("a", "sternum"), along: { x: out, y: 0, z: 0 } }, { least: 0.4 }),
    ],
  });
}

/** The head stays clear of the roof and of the frame of the door until a beat. */
function ducks(until: string): IAutoMovieStagingGroup {
  const [act, name] = until.split("/") as [string, string];
  return AutoMovieMotionReach.apart({
    id: "the head keeps clear", location: here(), from: STAGE_START, a: { bodies: ["a"], only: [{ body: "a", part: "head" }] }, b: { bodies: ["car"] }, margin: 0.02, yields: "a", lasts: at(`${act}/way/goes/${name}`),
  });
}

/** Knees and hips are nearly stretched at a moment. */
function straight(from: IAutoMovieInstantReference, arrives: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  const bend = (of: string) => ({ coordinate: { body: "a", of, axis: "flexion" }, value: 4, spread: 10 });
  return AutoMovieMotionPosture.show({ id: "stretches", location: here(), from, bends: [bend("leftLowerLeg"), bend("rightLowerLeg"), bend("leftUpperLeg"), bend("rightUpperLeg")], arrives, lasts: 0 });
}

/** The hips over a place, turned about the vertical. Their height follows. */
function faces(place: IAutoMovieFrameReference, facing: number, x: number = 0): IAutoMovieMotionPlacing {
  return { frame: onPart("a"), in: place, place: { x, z: 0 }, facing, spread: { distance: 0.06, angle: 12 } };
}

/** A sole over the sill of a door. */
function overSill(door: "driver" | "passenger", side: AutoMovieBodySide): IAutoMovieMotionPlacing {
  return { frame: onPart("a", `${side}Sole`), in: onPart("car", `${door}Seat`), place: { x: door === "driver" ? 0.35 : -0.35, y: -0.03, z: 0.25 }, spread: { distance: 0.05, angle: 25 } };
}

/** A sole over the ground. */
function raised(place: IAutoMovieFrameReference, side: AutoMovieBodySide): IAutoMovieMotionPlacing {
  return { frame: onPart("a", `${side}Sole`), in: place, place: { x: 0, y: 0.05, z: 0 }, spread: { distance: 0.05, angle: 20 } };
}

/** The trunk leans forward by so many degrees. */
function trunk(degrees: number): playRows.IShown {
  return { "spine.flexion": degrees / 2, "chest.flexion": degrees / 2 };
}

/** Somewhere on the cushion, turned any way. */
const SEATED: IAutoMovieDirections = { x: bounded(0.12), y: ZERO, z: bounded(0.1), turnX: OPEN, turnY: OPEN, turnZ: bounded(15) };
const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(20), turnZ: bounded(10) };
