import { AutoMovieArchetypeBicycle } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieRigidTransform, IAutoMovieStagingInfluence, IAutoMovieStagingInstant } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { outOf } from "../../../internal/whole-body/outOf";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { goesWay } from "./goesWay";
import { inCar } from "./inCar";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { standsUntil } from "./standsUntil";
import { stick } from "./stick";
import { upright } from "./upright";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Somebody who wheels a bicycle by its grip, who glides without weight from rail to rail, whom a car
 * strikes, and who dives out of its way.
 *
 * All places, degrees and seconds are chosen.
 *
 * Whoever is struck is let go at the touch. The limits of the joints alone hold the body from then on.
 */
export function besideVehicleCases(): readonly IStagedCase[] {
  return [wheeled(), glided(), struck(), dodged()];
}

/** On the left of the bicycle with the right hand on its left grip. The bicycle goes as the hips do. */
function wheeled(): IStagedCase {
  const walk = { step: 0.6, steps: 6, seconds: 0.58, first: "left" } as const;
  const far: number = (walk.steps - 1) * walk.step;
  const [begins, ends]: readonly [number, number] = [START + CLOSES, START + CLOSES + goesAlong.lasts(walk)];
  const bicycle = (): IPlacedModel => placeModel({
    declaration: AutoMovieArchetypeBicycle.create({ location: here(), id: "bicycle", lean: 35, handlebarWidth: 0.42, gripDiameter: 2 * GRIP, mass: 11, gears: [{ chainring: 34, sprocket: 17 }] }, 1), at: { x: -0.55, y: 0, z: -0.15 },
  });
  return companyCase("beside-bicycle-wheeled", {
    seconds: ends + 0.5, persons: [{ id: "a", moves: true }], things: () => [bicycle()],
    does: () => {
      const { position, rotation }: IAutoMovieRigidTransform = bicycle().body.start!.place;
      const along = (seconds: number, z: number, speed: number): goesWay.IMark => ({ at: seconds, place: { ...position, z: position.z + z }, turned: rotation, speed });
      const pace: number = walk.step / walk.seconds;
      return [
        standsUntil("a", at("walks/begin")), goesAlong({ id: "walks", from: at(STAGE_START.id, begins), ...walk }),
        goesWay("bicycle", { type: "world" }, [along(0, 0, 0), along(begins, 0, 0), along(begins + 1, pace / 2, pace), along(ends - 0.6, far - 0.3 * pace, pace), along(ends, far, 0), along(ends + 0.5, far, 0)]),
        ...rollsOn("bicycle", ["frontSpin", "rearSpin"]), jointKept("bicycle", "steering", 0), propAct.shapes("right closes", BEGIN, "right", FINGERS.gripped, CLOSES, null),
        AutoMovieMotionContact.hold({
          ...barGrip.join("right", { on: onPart("bicycle", "leftGrip"), radius: GRIP }), id: "holds the grip", location: here(), from: BEGIN, arrives: CLOSES, lasts: null, stance: UNSTATED,
        }),
        promised("the walker stays beside it", here(), during(at("holds the grip/contact"), null), { type: "distance", from: onPart("bicycle", "saddle"), to: onPart("a"), along: AXES.left }, { least: limbs.metre(0.3) }),
      ];
    },
  });
}

/** One hand pulls the body along at a rail and lets go. The body goes on by itself until the same hand catches the next rail. */
function glided(): IStagedCase {
  const [coast, apart]: readonly [number, number] = [2.4, 2.2];
  const rail = (id: string, z: number) => stick({ id, radius: GRIP, length: 1, mass: null, at: { x: 0.45, y: 1.75, z } });
  const grip = (id: string, span: Pick<IContact, "from" | "to" | "sets">): IContact => barGrip.touch("left", { on: upright(onPart(id, "middle"), "left"), radius: GRIP }, span);
  const hips = (z: number) => ({ frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { x: 0, y: 0, z }, facing: 0, spread: { distance: 0.08, angle: 20 } });
  // Nothing has weight here, so what pulls down everywhere is taken from the body again.
  const weightless: IAutoMovieStagingInfluence = {
    type: "influence", id: "no weight", location: here(), when: during(STAGE_START, null), law: { type: "field", on: { bodies: ["a"] }, in: { type: "world" }, even: { x: 0, y: STAGE_GRAVITY, z: 0 } },
  };
  return companyCase("beside-spacecraft-glide", {
    seconds: 1.8 + coast + 1.8, persons: [{ id: "a", at: { x: 0, y: 0.5, z: 0 }, moves: true }], boxes: [rail("first", 0.35), rail("second", 0.35 + apart)],
    does: () => [
      weightless, propAct.shapes("left closes", STAGE_START, "left", FINGERS.gripped, 0.7, at("glides/off")), propAct.shapes("left closes again", at("glides/reached"), "left", FINGERS.gripped, 0.4, null),
      AutoMovieMotionPassage.course({
        id: "glides", location: here(), from: STAGE_START, balanced: [],
        beats: [beat("held", 0.8, { root: hips(0) }), beat("off", 1, { root: hips(0.45) }), beat("reached", coast - 0.4), beat("caught", 0.4), beat("stopped", 1.2, { root: hips(apart) })],
        contacts: [grip("first", { from: "held", to: "off", sets: "begin" }), grip("second", { from: "caught", to: null, sets: "off" })],
      }),
      promised("the body glides on", here(), at("glides/caught"), { type: "distance", from: held(onPart("a"), at("glides/off")), to: onPart("a"), along: AXES.ahead }, { least: 1 }),
    ],
  });
}

/** The car comes from the left of the person and brakes from the touch on. The body is thrown by it. */
function struck(): IStagedCase {
  /** The first moment at which the car touches the person. */
  const touch: IAutoMovieStagingInstant = {
    type: "instant", id: "struck", location: here(),
    at: { type: "event", that: { type: "within", measure: { type: "clearance", a: { bodies: ["car"] }, b: { bodies: ["a"] } }, within: { most: 0 } } },
  };
  return companyCase("beside-car-strikes", {
    seconds: 4, persons: [{ id: "a", at: { x: 0.2, y: 0, z: 0 }, facing: 90, moves: true }], things: () => [inCar.sedan("key", [])],
    does: () => [
      touch, standsUntil("a", at("struck")), ...comes([{ at: 0, z: -9, speed: 7 }, { at: 1, z: -2, speed: 7 }, { at: 3, z: 5, speed: 0 }, { at: 4, z: 5, speed: 0 }]),
      metBy(["car"], ["a"], { type: "solid", moves: "b" }), metBy(["a"], ["ground"], { type: "solid" }),
      promised("the body goes along with the car", here(), at("struck", 1.5), { type: "distance", from: held(onPart("a"), at("struck")), to: onPart("a"), along: AXES.ahead }, { least: 1 }),
      promised("the body comes down", here(), at(STAGE_START.id, 4), { type: "distance", from: onPart("ground", "top"), to: onPart("a"), along: AXES.up }, { most: limbs.metre(0.4) }),
    ],
  });
}

/** Both feet push off, both palms come down first, and the front of the body after them. The car goes past behind the feet. */
function dodged(): IStagedCase {
  /** A place on the ground so many metres ahead of the person, who looks to the left of the car, and to their left. */
  const floor = (ahead: number, left: number = 0): IAutoMovieFrameReference => shifted(onPart("ground", "top"), { x: 0.6 + ahead, z: -left }, turnedBy("y", 90));
  const hips = (ahead: number, y: number) => ({ frame: onPart("a"), in: floor(ahead), place: { x: 0, y, z: 0 }, spread: { distance: 0.12, angle: 40 } });
  const stands = (side: AutoMovieBodySide): readonly IContact[] => [["Heel", "crouched"], ["ToePads", "off"]].map(([part, to]) => ({ a: onPart("ground", "top"), b: onPart("a", `${side}${part}`), hold: { ...keptFrom(STAGE_START), turnX: OPEN }, from: "begin", to: to!, sets: null }));
  const lies = (part: string, ahead: number, from: string): IContact => ({ a: floor(ahead), b: onPart("a", part), hold: LYING, from, to: null, sets: null });
  return companyCase("beside-car-dodged", {
    seconds: 3.4, persons: [{ id: "a", at: { x: 0.6, y: 0, z: 0 }, facing: 90, moves: true }], things: () => [inCar.sedan("key", [])],
    does: () => [
      ...comes([{ at: 0, z: -9, speed: 4 }, { at: 3.4, z: 4.6, speed: 4 }]), metBy(["a"], ["ground"], { type: "solid" }),
      AutoMovieMotionPassage.course({
        id: "dives", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "crouched" }],
        beats: [beat("crouched", 0.4, { root: hips(0.05, 0.65) }), beat("off", 0.25, { root: hips(0.45, 0.75) }), beat("landed", 0.45), beat("down", 0.25), beat("lain", 0.5)],
        contacts: [
          ...SIDES.flatMap(stands), ...SIDES.map((side): IContact => ({ a: floor(2.45, 0.22 * outOf(side)), b: onPart("a", `${side}Palm`), hold: LYING, from: "landed", to: null, sets: "off" })),
          lies("sternum", 2.15, "down"), lies("abdomen", 1.85, "down"),
        ],
      }),
      promised("the car goes past", here(), during(STAGE_START, null), { type: "clearance", a: { bodies: ["car"] }, b: { bodies: ["a"] } }, { least: 0.05 }),
    ],
  });
}

/** The way of the car straight ahead, with wheels that roll. */
function comes([first, second, ...others]: readonly [IDriven, IDriven, ...IDriven[]]) {
  const mark = ({ z, ...rest }: IDriven): goesWay.IMark => ({ ...rest, place: { x: 0, y: 0, z } });
  return [goesWay("car", { type: "world" }, [mark(first), mark(second), ...others.map(mark)]), ...rollsOn("car", WHEELS)];
}

/** Where the car is at a second, in metres along its way, and its metres per second there. */
interface IDriven {
  readonly at: number;
  readonly z: number;
  readonly speed: number;
}

const START: number = 0.3;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, START);
/** Seconds in which the hand comes to the grip. */
const CLOSES: number = 0.8;
/** Radius of the grip of the bicycle and of the rails. */
const GRIP: number = 0.0115;
const WHEELS: readonly string[] = ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"];
const NEAR = bounded(0.1);
const TILTS = bounded(35);
/** Somewhere near the place, on the ground. */
const LYING: IAutoMovieDirections = { x: NEAR, y: ZERO, z: NEAR, turnX: TILTS, turnY: TILTS, turnZ: TILTS };
