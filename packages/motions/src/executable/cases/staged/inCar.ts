import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { placeSitter } from "./placeSitter";

/**
 * The person `a` sits in front in a parked sedan `car`, faces ahead and does something there.
 *
 * The car stands at the origin and faces +Z, with the wheel on its left. Whoever sits has both
 * feet on the floor ahead of the knees and both hands over the lap.
 */
export function inCar(name: string, { seconds, start = "key", side = "driver", car = [], bears = ["left"], things = () => [], misses, does }: inCar.IRide): IStagedCase {
  return {
    name,
    stage: (person) => {
      const sitter: IPlacedModel = placeSitter({ id: "a", person, on: { x: 0, y: 0, z: -HIP }, sole: -inCar.CUSHION, ahead: 30, values: OVER_LAP });
      const { start: sits, ...body } = sitter.body;
      const placed: readonly IPlacedModel[] = [
        inCar.sedan(start, car), { ...sitter, body: { ...body, start: { ...sits!, in: onPart("car", `${side}Seat`) } } }, ...things(person),
      ];
      return {
        seconds, bodies: [GROUND, ...placed.map((one) => one.body)], declarations: placed.map(({ declaration }) => declaration), ...(misses === undefined ? {} : { misses }),
        statements: [
          ...(bears === null ? [] : [
            borne("a sits", null, ["a"], [seat(side), ...bears.flatMap(sole)]),
            // The other foot stays until the acts begin.
            ...SIDES.filter((other) => !bears.includes(other)).map((other) => borne(`${other} foot waits`, inCar.BEGIN, [], sole(other))),
          ]),
          ...does(),
        ],
      };
    },
  };
}
export namespace inCar {
  /** What happens in the car. */
  export interface IRide extends Pick<IStagedCase.IStage, "seconds" | "misses"> {
    /** What starts the engine. A key when absent. */
    readonly start?: "key" | "button";
    /** The seat. That of the driver when absent. */
    readonly side?: "driver" | "passenger";
    /** Joints of the car that do not begin at rest. */
    readonly car?: readonly IAutoMovieStagingValue[];
    /** The feet that stay on the floor to the end, the left one when absent. `null`, the acts say what bears the person. */
    readonly bears?: readonly AutoMovieHumanSide[] | null;
    /** Further models. */
    readonly things?: (person: IStagedCase.PersonName) => readonly IPlacedModel[];
    /** The acts and the promises. */
    readonly does: () => readonly IAutoMovieStagingStatement[];
  }

  /** The begin of the acts. */
  export const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
  /** Metres from the floor to the top of the cushion: what the driver's height over the floor leaves below the hip point. */
  export const CUSHION: number = 0.1825;

  /** The parked sedan, with the ground below its middle at a place. */
  export function sedan(start: "key" | "button", values: readonly IAutoMovieStagingValue[], place: IAutoMovieVector3 = ORIGIN): IPlacedModel {
    const { body, ...placed } = placeModel({
      declaration: AutoMovieArchetypeCar.create({
        location: here(), id: "car", kind: "sedan", drive: "left", cockpit: { transmission: "automatic", start, parkingBrake: "lever" },
        steeringDiameter: 0.37, steeringAngle: 22, pedalTravel: 0.05, bonnetSwing: 52, recline: 28, bumpTravel: 0.075, droopTravel: 0.08, seatHeight: 0.28, hipAboveSeat: 0.0975,
        pedalPlane: 60, seatAft: 0.85, frontOverhang: 0.9, steeringRatio: 16, lockTurns: 2.4, bootSwing: 90, wheelDiameter: 0.632,
        measurements: { corolla: { height: 1.445, mass: 1360 }, camry: { length: 4.9, mass: 1580 } },
      }, 1), at: place, fixed: true,
    });
    return { ...placed, body: { ...body, start: { ...body.start!, values } } };
  }

  /** A catch keeps a joint of the car where it begins, until something else moves it. */
  export function waits(of: string, value: number, until: IAutoMovieInstantReference): IAutoMovieStagingGroup {
    const values: readonly [IAutoMovieStagingValue] = [{ of, value }];
    return AutoMovieMotionPosture.play({ id: `${of} waits`, location: here(), from: STAGE_START, body: "car", pace: { type: "keyed" }, keys: [{ when: 0, values }, { when: until, values }] });
  }

  /** A catch keeps a joint of the car where it is, to the end. */
  export function stays(of: string, value: number, from: IAutoMovieInstantReference = STAGE_START): IAutoMovieStagingGroup {
    return AutoMovieMotionPosture.show({ id: `${of} stays`, location: here(), from, bends: [{ coordinate: { body: "car", of }, value }], arrives: 0, lasts: null });
  }

  /** Where the seat of a person rests on a cushion, facing ahead. */
  export function cushion(side: "driver" | "passenger" = "driver"): IAutoMovieFrameReference {
    return shifted(onPart("car", `${side}Seat`), { z: -HIP });
  }
}

function seat(side: "driver" | "passenger") {
  // The pelvis tips over the seat bones as the trunk leans.
  return { a: inCar.cushion(side), b: onPart("a", "seat"), hold: { ...keptFrom(STAGE_START), turnX: { type: "open" } } } as const;
}
function sole(side: AutoMovieHumanSide) {
  return FOOT_PARTS.map((part) => ({ a: onPart("car", "driverLeftRest"), b: onPart("a", `${side}${part}`), hold: keptFrom(STAGE_START) }));
}
function borne(id: string, lasts: IAutoMovieInstantReference | null, balanced: readonly string[], [first, ...others]: readonly AutoMovieMotionContact.IBear["ends"][number][]): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.bear({ id, location: here(), from: STAGE_START, lasts, balanced, pose: UNSTATED, ends: [first!, ...others] });
}

/** Metres from the front edge of the cushion back to the hip point of the seat. */
const HIP: number = 0.38;
/** Hands that hang would be inside the door and the console. */
const OVER_LAP: readonly IAutoMovieStagingValue[] = SIDES.flatMap((side) => [
  { of: `${side}UpperArm`, axis: "x", value: 15 }, { of: `${side}LowerArm`, axis: "flexion", value: 75 },
]);
