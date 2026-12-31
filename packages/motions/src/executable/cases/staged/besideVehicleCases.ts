import { AutoMovieArchetypeBicycle } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRigidTransform, IAutoMovieStagingRotation } from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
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
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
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
import { partModel } from "./partModel";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { standsStill } from "./standsStill";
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
 * The driver brakes at the second that follows from the way of the car. The body is thrown when the car
 * touches it. From then on hips and back are led, and the limbs are left to the limits of their joints.
 */
export function besideVehicleCases(model = partModel.from): readonly IStagedCase[] {
  return [wheeled(model), glided(), struck(), dodged()];
}

/** On the left of the bicycle with the right hand on its left grip. The bicycle goes as the hips do. */
function wheeled(model: typeof partModel.from): IStagedCase {
  const walk = { step: 0.6, steps: 6, seconds: 0.58, first: "left" } as const;
  const far: number = (walk.steps - 1) * walk.step;
  const [begins, ends]: readonly [number, number] = [START + CLOSES, START + CLOSES + goesAlong.lasts(walk)];
  const bicycle = (): IPlacedModel => placeModel({
    declaration: model("bicycle", AutoMovieArchetypeBicycle.part, { handlebarWidth: 0.42, gripDiameter: 2 * GRIP, mass: 11, gears: [{ chainring: 34, sprocket: 17 }] }), at: { x: -0.55, y: 0, z: -0.15 },
  });
  return companyCase.using("beside-bicycle-wheeled", bicycle, (bike) => ({
    seconds: ends + 0.5, persons: [{ id: "a", moves: true }], things: () => [bike],
    does: () => {
      const { position, rotation }: IAutoMovieRigidTransform = bike.body.start!.place;
      const along = (seconds: number, z: number, speed: number): goesWay.IMark => ({ at: seconds, place: { ...position, z: position.z + z }, turned: rotation, speed });
      const pace: number = walk.step / walk.seconds;
      return [
        standsUntil("a", at("walks/begin")), goesAlong({ id: "walks", from: at(STAGE_START.id, begins), ...walk }),
        goesWay("bicycle", { type: "world" }, [along(0, 0, 0), along(begins, 0, 0), along(begins + 1, pace / 2, pace), along(ends - 0.6, far - 0.3 * pace, pace), along(ends, far, 0), along(ends + 0.5, far, 0)]),
        ...rollsOn("bicycle", ["frontSpin", "rearSpin"]), jointKept("bicycle", "steering", 0), propAct.shapes("right closes", BEGIN, "right", barGrip.closed(GRIP), CLOSES, null),
        AutoMovieMotionContact.hold({
          ...barGrip.join("right", { on: onPart("bicycle", "leftGrip"), radius: GRIP }), id: "holds the grip", location: here(), from: BEGIN, arrives: CLOSES, lasts: null, stance: UNSTATED,
        }),
        bodySeen.past(onPart("a"), onPart("bicycle", "seat"), AXES.left, ["holds the grip/contact", null], { least: limbs.metre(0.3) }),
      ];
    },
  }));
}

/** One hand pulls the body along at a rail and lets go. The body goes on evenly until the same hand catches the next rail and stops it. */
function glided(): IStagedCase {
  const [apart, pulls]: readonly [number, number] = [2.2, 0.45];
  /** Seconds at which the hand holds the rail, lets go, opens for the next one and has it, and at which the body stands. */
  const [holds, off, opens, caught, stopped, seconds] = [0.8, 1.8, 3.8, 4.2, 4.65, 6] as const;
  const pace: number = (apart - pulls) / (caught - off + (stopped - caught) / 2);
  const moment = (second: number) => at(STAGE_START.id, second);
  const along = (second: number, z: number, speed: number): goesWay.IMark => ({ at: second, place: { x: 0, y: 0, z }, speed });
  const rail = (id: string, z: number) => stick({ id, radius: GRIP, length: 1, mass: null, at: { x: 0.45, y: 1.75, z } });
  const grip = (id: string) => barGrip.join("left", { on: upright(onPart(id, "middle"), "left"), radius: GRIP });
  return companyCase("beside-spacecraft-glide", {
    seconds, persons: [{ id: "a", at: { x: 0, y: 0.5, z: 0 }, moves: true }], boxes: [rail("first", 0.35), rail("second", 0.35 + apart)],
    does: () => [
      // Craft and body fall together, so nothing weighs.
      AutoMovieMotionForce.draw({ id: "falls with the craft", location: here(), from: STAGE_START, field: { on: { bodies: ["a"] }, in: { type: "world" }, even: { x: 0, y: STAGE_GRAVITY, z: 0 } }, lasts: null }),
      goesWay("a", held(onPart("a"), STAGE_START), [along(0, 0, 0), along(holds, 0, 0), along(off, pulls, pace), along(caught, pulls + pace * (caught - off), pace), along(stopped, apart, 0), along(seconds, apart, 0)]),
      propAct.shapes("left closes", STAGE_START, "left", barGrip.closed(GRIP), 0.7, moment(off)), propAct.shapes("left closes again", moment(opens), "left", barGrip.closed(GRIP), caught - opens, null),
      ...propAct.steadies("holds", "left", STAGE_START, grip("first"), holds, off - holds, null), ...propAct.steadies("catches", "left", moment(off), grip("second"), caught - off, null),
      bodySeen.moved(onPart("a"), "holds/end", "catches/contact", { least: 1 }, AXES.ahead),
    ],
  });
}

/** The car comes from the left of the person and brakes hard from the touch on. The body is thrown ahead of it, comes down on its back with the head first, and slides until it lies. */
function struck(): IStagedCase {
  /** The car's speed, where its middle is at the begin, and metres from there to its front and from the middle of the person to the arm that it meets. */
  const [speed, begins, front, arm] = [7, -9, 2.28, 0.25] as const;
  const touch: number = (-begins - front - arm) / speed;
  /** Seconds and metres in which it stops at seven tenths of the weight. */
  const stops: number = speed / 6.9;
  const reached: number = begins + speed * touch;
  /** Hips over a place of the ground so many metres along the way of the car. */
  const hips = (y: number, z: number, turned: IAutoMovieStagingRotation) => ({ frame: onPart("a"), in: shifted(GROUND_TOP, { x: 0.2, y, z }, turned), place: ORIGIN, spread: { distance: 0.12, angle: 40 } });
  const back = (part: string): IContact => ({ a: shifted(GROUND_TOP, undefined, turnedBy("y", 180)), b: onPart("a", part), hold: { ...LYING, x: OPEN, z: OPEN }, from: "down", to: null, sets: null });
  return companyCase("beside-car-strikes", {
    seconds: 4, persons: [{ id: "a", at: { x: 0.2, y: 0, z: 0 }, facing: 90, moves: true }], things: () => [inCar.sedan("key", [])],
    does: () => [
      standsUntil("a", at("hit/met")),
      ...comes([{ at: 0, z: begins, speed }, { at: touch, z: reached, speed }, ...[touch + stops, 4].map((second) => ({ at: second, z: reached + (speed * stops) / 2, speed: 0 }))]),
      metBy(["a"], ["ground"], { type: "solid" }),
      AutoMovieMotionStrike.outcomes({
        id: "hit", location: here(), after: STAGE_START, latest: at(STAGE_START.id, touch + 0.5),
        cases: [{
          id: "struck", a: { bodies: ["car"] }, b: { bodies: ["a"] }, statements: [AutoMovieMotionPassage.course({
            id: "thrown", location: here(), from: at("hit/met"), balanced: [],
            beats: [beat("off", 0.1, { root: hips(0.95, 0.7, turnedBy("y", 90)) }), beat("down", 0.55, { root: hips(0.15, 4.6, SUPINE) }), beat("lain", 0.9, { root: hips(0.12, 7.8, SUPINE) })],
            contacts: [back("seat"), back("upperBack")],
          })],
        }],
        otherwise: [standsStill("a", here(), null, at("hit/met"))],
      }),
      bodySeen.moved(onPart("a"), "hit/met", at("hit/met", 1.5), { least: 1 }, AXES.ahead),
      bodySeen.past(onPart("a"), GROUND_TOP, AXES.up, at(STAGE_START.id, 4), { most: limbs.metre(0.4) }),
    ],
  });
}

/** Both feet push off, both palms come down first, and the front of the body after them. The car goes past behind the feet. */
function dodged(): IStagedCase {
  /** A place on the ground so many metres ahead of the person, who looks to the left of the car, and to their left. */
  const floor = (ahead: number, left: number = 0): IAutoMovieFrameReference => shifted(GROUND_TOP, { x: 0.6 + ahead, z: -left }, turnedBy("y", 90));
  const hips = (ahead: number, y: number) => ({ frame: onPart("a"), in: floor(ahead), place: { x: 0, y, z: 0 }, spread: { distance: 0.12, angle: 40 } });
  const stands = (side: AutoMovieBodySide): readonly IContact[] => [["Heel", "crouched"], ["ToePads", "off"]].map(([part, to]) => ({ a: GROUND_TOP, b: onPart("a", `${side}${part}`), hold: { ...keptFrom(STAGE_START), turnX: OPEN }, from: "begin", to: to!, sets: null }));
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

/** On the back, with the head along `+Z`. */
const SUPINE: IAutoMovieStagingRotation = { ...LEVEL, turns: [{ axis: "y", degrees: 180 }, { axis: "x", degrees: -90 }] };
const START: number = 0.3;
/** Seconds in which the hand comes to the grip. */
const CLOSES: number = 0.8;
/** Radius of the grip of the bicycle and of the rails. */
const GRIP: number = 0.0115;
const WHEELS: readonly string[] = ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"];
const NEAR = bounded(0.1);
const TILTS = bounded(35);
/** Somewhere near the place, on the ground. */
const LYING: IAutoMovieDirections = { x: NEAR, y: ZERO, z: NEAR, turnX: TILTS, turnY: TILTS, turnZ: TILTS };
