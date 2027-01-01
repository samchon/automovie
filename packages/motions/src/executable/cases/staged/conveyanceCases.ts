import {
  AutoMovieArchetypeCableCar,
  AutoMovieArchetypeElevator,
  AutoMovieArchetypeHammock,
  AutoMovieArchetypePart,
  AutoMovieArchetypePogoStick,
  AutoMovieArchetypeRailCarriage,
  AutoMovieArchetypeRoundabout,
  AutoMovieArchetypeSeesaw,
  AutoMovieArchetypeSwing,
  AutoMovieArchetypeWallClock,
} from "@automovie/archetypes";
import { AutoMovieEnvironmentLift } from "@automovie/environments";
import type { IAutoMovieFrameReference, IAutoMoviePartModel, IAutoMovieStagingBound, IAutoMovieStagingKeys, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assure } from "../../../internal/test/staging/assure";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { movedCase } from "./movedCase";
import { partModel } from "./partModel";
import { promised } from "./promised";
import { thingMoves } from "./thingMoves";

/**
 * Lifts, trains, cable cars and what hangs, rocks or turns on a playground move without anyone on
 * them. A swing that nobody pushes loses a stated share of its angle with every swing. Metres,
 * degrees and seconds are chosen.
 */
export function conveyanceCases(): readonly IStagedCase[] {
  return [
    ...Object.entries(MOVES).map(([name, row]) => "oscillation" in row
      ? rockingCase(`conveyance-${name}`, row)
      : movedCase(`conveyance-${name}`, [row])),
    landingsFollow(),
  ];
}

/**
 * The lift of a building opens at the lobby, rises and opens above. The act moves the car and its
 * own door, and the doors of both landings follow by the couplings of the place.
 */
function landingsFollow(): IStagedCase {
  const [gap, wall, open, stops] = [0.08, 0.05, 0.4, { lobby: 0, upper: 3 }];
  return {
    name: "conveyance-lift-landings",
    stage: () => {
      const { cars, stops: landings, couplings = [] } = AutoMovieEnvironmentLift.lift({
        ...AutoMovieArchetypeElevator.lift({ mass: 750, wall, leaf: 0.03 }, 1),
        stops, rest: { stop: "lobby", doors: "closed" }, gap, landingDepth: 1.5, unlocking: 0.35,
        build: {
          wall, slab: wall,
          shaft: { color: "#9aa1a8", metallic: 0, roughness: 0.8 },
          landing: { color: "#5d6166", metallic: 0, roughness: 0.8 },
        },
      });
      const [cab, fill] = [cars[0]?.model, landings?.[0]?.doors?.fill];
      assure(
        cab !== undefined && "part" in cab &&
        fill?.type === "model" && "part" in fill.model,
        "The lift declares its car and the doors of its first landing.",
      );
      const carModel = AutoMovieArchetypePart.model("car", cab);
      const leaves = AutoMovieArchetypePart.model("doors", fill.model);
      const car: IPlacedModel = placed(carModel);
      const doors = Object.entries(stops).map(([id, height]) => {
        const { body, ...model } = placeModel({
          declaration: leaves, at: { x: 0, y: height, z: gap }, fixed: true,
        });
        const start = { ...body.start!, shift: { z: sum({ value: wall, factor: 0.5 }) } };
        // Each guide measures the same shoe from its own landing and the car floor.
        const offset = { y: sum({ value: wall, factor: -1 }), z: id === "lobby" ? -0.25 : -1.15 };
        const shoe = shifted({ type: "world" }, offset);
        const shaft = shifted(shifted({ type: "world" }, { y: height }), offset);
        return { ...model, body: { ...body, id, start }, shoe, shaft };
      });
      /** Keep the guide in the carrier's original frame as the carrier moves. */
      const riding = (thing: IPlacedModel, frame: IAutoMovieFrameReference): IAutoMovieFrameReference => {
        const start = thing.body.start!;
        return {
          type: "carried", frame,
          from: {
            type: "offset", from: start.in, by: start.place,
            ...(start.shift === undefined ? {} : { shift: start.shift }),
          },
          to: onPart(thing.body.id),
        };
      };
      const leaf = (id: string, seconds: readonly [number, number], within: IAutoMovieStagingBound): IAutoMovieStagingStatement =>
        promised(`${id} from ${seconds.join(" to ")}`, here(), during(at(STAGE_START.id, seconds[0]), at(STAGE_START.id, seconds[1])), { type: "coordinate", coordinate: { body: id, of: "leftDoor" } }, within);
      const values: readonly (readonly [number, number])[] = [[0.3, 0], [1.3, open], [1.8, open], [2.8, 0], [6.2, 0], [7.2, open]];
      return {
        seconds: 7.8, bodies: [GROUND, car.body, ...doors.map(({ body }) => body)], declarations: [car.declaration, doors[0]!.declaration],
        statements: [
          ...thingMoves({ thing: car, marks: [{ at: 0 }, { at: 3 }, { at: 4, y: 0.6 }, { at: 5, y: 2.4 }, { at: 6, y: 3 }, { at: 7.6, y: 3 }], keys: { leftDoor: values, rightDoor: values } }),
          // The rails of the shaft leave the car its way up and down.
          ...doors.map((door): IAutoMovieStagingStatement => ({
            type: "relation", id: `rails at ${door.body.id}`, location: here(), during: during(STAGE_START, null), meet: "frames",
            a: riding(door, door.shaft), b: riding(car, door.shoe), hold: { y: OPEN },
          })),
          AutoMovieMotionPosture.follow({
            id: "landings", location: here(), from: STAGE_START, lasts: null, couplings,
            members: [
              { joint: { thing: ["cab"], joint: "leftDoor" }, as: { type: "coordinate", coordinate: { body: "car", of: "leftDoor" } } },
              { joint: { thing: ["cab"], joint: "rightDoor" }, as: { type: "coordinate", coordinate: { body: "car", of: "rightDoor" } } },
              ...Object.keys(stops).flatMap((stop) => [
                { joint: { thing: ["stops", stop], joint: "cab" }, as: { type: "direction", relation: `rails at ${stop}`, direction: "y" } as const },
                { joint: { thing: ["stops", stop, "doors"], joint: "leftDoor" }, as: { type: "coordinate", coordinate: { body: stop, of: "leftDoor" } } as const },
                { joint: { thing: ["stops", stop, "doors"], joint: "rightDoor" }, as: { type: "coordinate", coordinate: { body: stop, of: "rightDoor" } } as const },
              ]),
            ],
          }),
          leaf("lobby", [1.4, 1.7], { least: sum(open, -0.02) }), leaf("upper", [0, 6], { most: 0.01 }),
          leaf("lobby", [3, 7.6], { most: 0.01 }), leaf("upper", [7.3, 7.6], { least: sum(open, -0.02) }),
        ],
      };
    },
  };
}

function placed(declaration: IAutoMoviePartModel, y: number = 0): IPlacedModel {
  return placeModel({ declaration, at: { x: 0, y, z: 0 } });
}

function standing(declaration: IAutoMoviePartModel): IPlacedModel {
  return placeModel({ declaration, at: ORIGIN, fixed: true });
}

/** A fixed support, the first excursion and the required opposite turn. */
interface IRocking {
  readonly make: () => IPlacedModel;
  readonly joint: string;
  readonly degrees: number;
  readonly oscillation: IAutoMovieStagingKeys.IOscillation;
  readonly lasts: number;
  readonly seconds: number;
  readonly opposite: { readonly second: number; readonly least: number; readonly most: number };
}

/** Kinematics supplies every reversal from the one authored key. */
function rockingCase(name: string, row: IRocking): IStagedCase {
  return {
    name,
    stage: () => {
      const thing = row.make();
      const body = thing.body.id;
      const { joint, degrees, oscillation, lasts, opposite } = row;
      return {
        seconds: row.seconds,
        bodies: [GROUND, thing.body],
        declarations: [thing.declaration],
        statements: [
          ...thingMoves({ thing, marks: [{ at: 0 }], lasts }),
          {
            type: "keys", id: `${body} turns`, location: here(), body, pace: { type: "eased" },
            keys: [{ at: STAGE_START, values: [{ of: joint, value: degrees }] }],
            oscillation,
          },
          promised(
            `${body} ${joint} reaches peak`, here(), at(STAGE_START.id, opposite.second),
            { type: "coordinate", coordinate: { body, of: joint } },
            { least: opposite.least, most: opposite.most },
          ),
        ],
      };
    },
  };
}

const AXLES: readonly string[] = ["frontTruckFrontAxle", "frontTruckRearAxle", "rearTruckFrontAxle", "rearTruckRearAxle"];
const carriage = () => placed(partModel("carriage", AutoMovieArchetypeRailCarriage.part({ seatHeight: 0.45 })));
const lift = () => placed(partModel("lift", AutoMovieArchetypeElevator.part({ mass: 750, wall: 0.05, leaf: 0.03 })), 0.05);
const cabin = () => placed(partModel("cabin", AutoMovieArchetypeCableCar.part()), 4);

/** Chosen sizes of a playground, metres and kilograms. */
const SWING = {
  pivot: 2.4, clearance: 0.4, seatWidth: 0.45, seatDepth: 0.17, grip: 0.6, sideAllowance: 0.3, postDiameter: 0.08, beamDiameter: 0.1, seatMass: 4, mass: 104, thickness: 0.03, chainDiameter: 0.02, gripLength: 0.2,
} as const;
const SEESAW = {
  pivot: 0.55, length: 3, mass: 68, beamMass: 32, beamWidth: 0.12, beamDepth: 0.08, postWidth: 0.2, seatWidth: 0.3, seatDepth: 0.3, seatThickness: 0.04, handleRise: 0.45, handleInset: 0.15, handleDiameter: 0.03, gripOffset: 0.12, gripLength: 0.1,
} as const;
const ROUNDABOUT = { height: 0.2, radius: 1.5, mass: 290, discMass: 235, spindleRadius: 0.06, deck: 0.03, inboard: 0.1, barHeight: 0.8, barDiameter: 0.03, gripLength: 0.2 } as const;

/** The disc loses all its initial angular speed uniformly over the run. */
const SPIN = { degreesPerSecond: 120, seconds: 9 } as const;
const BRAKING = {
  ...sum({ value: SPIN.degreesPerSecond, factor: -1 }),
  by: [{ terms: [{ value: SPIN.seconds }], power: -1 }],
} as const;

const MOVES: Readonly<Record<string, movedCase.IRow | IRocking>> = {
  "lift-doors": { make: lift, marks: [{ at: 0 }], lasts: 6, keys: { leftDoor: [[0.5, 0], [2, 0.4], [4, 0.4], [5.6, 0]], rightDoor: [[0.5, 0], [2, 0.4], [4, 0.4], [5.6, 0]] } },
  "lift-rises": { make: lift, marks: [{ at: 0 }, { at: 1 }, { at: 2, y: 0.6 }, { at: 6, y: 5.4 }, { at: 7, y: 6 }, { at: 7.5, y: 6 }] },
  "train-leaves": { make: carriage, marks: [{ at: 0 }, { at: 2 }, { at: 6, z: 8 }, { at: 10, z: 32 }], rolls: AXLES, keys: { door: [[0.2, 0.6], [1.6, 0]] } },
  "train-arrives": { make: carriage, marks: [{ at: 0 }, { at: 3, z: 27 }, { at: 8, z: 48 }, { at: 10, z: 48 }], rolls: AXLES, keys: { door: [[8.4, 0], [9.8, 0.6]] } },
  "train-passes": { make: carriage, marks: [{ at: 0 }, { at: 4, z: 80 }], rolls: AXLES },
  // The cabin hangs behind as the rope starts and swings out while it goes on.
  "cable-car": { make: cabin, marks: [{ at: 0 }, { at: 2, y: 0.8, z: 4 }, { at: 8, y: 8, z: 40 }], keys: { hanger: [[0, 0], [1, 5], [3, -4], [5, 2], [7, -1], [8, 0]] } },
  "hammock-swings": {
    make: () => standing(partModel("hammock", AutoMovieArchetypeHammock.part())),
    joint: "hanger", degrees: 25, lasts: 8, seconds: 8.2,
    oscillation: { period: 2, cycles: 4, retention: 0.7, settle: true },
    opposite: { second: 1, least: -20.92, most: -20.91 },
  },
  "pogo-stick": {
    make: () => placed(partModel("pogo", AutoMovieArchetypePogoStick.part())),
    marks: [0, 1, 2, 3].flatMap((hop) => [{ at: hop }, { at: hop + 0.25, y: -0.08 }, { at: hop + 0.4 }, { at: hop + 0.7, y: 0.25 }]).concat({ at: 4 }),
    keys: { tip: [0, 1, 2, 3].flatMap((hop): readonly (readonly [number, number])[] => [[hop, 0], [hop + 0.25, 0.08], [hop + 0.4, 0]]) },
  },
  swing: {
    make: () => standing(partModel("swing", AutoMovieArchetypeSwing.part({ ...SWING }))),
    joint: "swing", degrees: 40, lasts: 11.6, seconds: 11.8,
    oscillation: { period: 2.9, cycles: 4, retention: 0.9 },
    opposite: { second: 1.45, least: -37.95, most: -37.94 },
  },
  seesaw: {
    make: () => standing(partModel("seesaw", AutoMovieArchetypeSeesaw.part({ ...SEESAW }))),
    joint: "beam", degrees: 14, lasts: 7.2, seconds: 7.4,
    oscillation: { period: 2.4, cycles: 3, retention: 1 },
    opposite: { second: 1.2, least: -14.01, most: -13.99 },
  },
  roundabout: {
    make: () => standing(partModel("roundabout", AutoMovieArchetypeRoundabout.part({ ...ROUNDABOUT }))),
    marks: [{ at: 0 }], lasts: SPIN.seconds,
    turns: { disc: { finish: 540, rate: { keys: [
      { at: STAGE_START, value: SPIN.degreesPerSecond, rate: BRAKING },
      { at: at(STAGE_START.id, SPIN.seconds), value: 0, rate: BRAKING },
    ] } } },
  },
  "clock-runs": { make: () => standing(partModel("clock", AutoMovieArchetypeWallClock.part())), marks: [{ at: 0 }], lasts: 5, turns: { secondHand: 6 } },
};
