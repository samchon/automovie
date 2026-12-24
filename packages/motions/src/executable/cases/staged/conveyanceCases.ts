import {
  AutoMovieArchetypeCableCar,
  AutoMovieArchetypeElevator,
  AutoMovieArchetypeHammock,
  AutoMovieArchetypePogoStick,
  AutoMovieArchetypeRailCarriage,
  AutoMovieArchetypeRoundabout,
  AutoMovieArchetypeSeesaw,
  AutoMovieArchetypeSwing,
  AutoMovieArchetypeWallClock,
} from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IStagedCase } from "./IStagedCase";
import { movedCase } from "./movedCase";
import type { thingMoves } from "./thingMoves";

/**
 * Lifts, trains, cable cars and what hangs, rocks or turns on a playground move without anyone on
 * them. A swing that nobody pushes loses a stated share of its angle with every swing. Metres,
 * degrees and seconds are chosen.
 */
export function conveyanceCases(): readonly IStagedCase[] {
  return [
    ...Object.entries(MOVES).map(([name, row]) => movedCase(`conveyance-${name}`, [row])),
    movedCase("conveyance-swing", [{ make: () => placed(AutoMovieArchetypeSwing.seat({ location: STAGE_LOCATION, ...SWING }), SWING.pivot), marks: swinging("pitch", 40, 2.9, 4, 0.9) }],
      () => [standing(AutoMovieArchetypeSwing.create({ location: STAGE_LOCATION, ...SWING }))]),
    movedCase("conveyance-seesaw", [{ make: () => placed(AutoMovieArchetypeSeesaw.beam({ location: STAGE_LOCATION, ...SEESAW }), SEESAW.pivot), marks: swinging("pitch", 14, 2.4, 3, 1) }],
      () => [standing(AutoMovieArchetypeSeesaw.create({ location: STAGE_LOCATION, ...SEESAW }))]),
    movedCase("conveyance-roundabout", [{ make: () => placed(AutoMovieArchetypeRoundabout.disc({ location: STAGE_LOCATION, ...ROUNDABOUT }), ROUNDABOUT.height), marks: ending(540, 9, 24) }],
      () => [standing(AutoMovieArchetypeRoundabout.create({ location: STAGE_LOCATION, ...ROUNDABOUT }))]),
  ];
}

function placed(declaration: IAutoMovieModelDeclaration, y: number = 0): IPlacedModel {
  return placeModel({ declaration, at: { x: 0, y, z: 0 } });
}

function standing(declaration: IAutoMovieModelDeclaration): IPlacedModel {
  return placeModel({ declaration, at: { x: 0, y: 0, z: 0 }, fixed: true });
}

/** Eight marks for each swing about a middle, whose angle shrinks by a share from one swing to the next. */
function swinging(axis: "pitch" | "roll", degrees: number, period: number, swings: number, keeps: number): readonly thingMoves.IMark[] {
  return Array.from({ length: swings * 8 + 1 }, (_, index) => ({ at: (period * index) / 8, [axis]: degrees * keeps ** (index / 8) * Math.cos((Math.PI * index) / 4) }));
}

/** A turn that begins fast and runs out evenly to rest. */
function ending(degrees: number, seconds: number, count: number): readonly thingMoves.IMark[] {
  return Array.from({ length: count + 1 }, (_, index) => ({ at: (seconds * index) / count, yaw: degrees * (1 - (1 - index / count) ** 2) }));
}

/** Seconds and values of a joint that swings about its rest and comes to it slowly. */
function dying(degrees: number, period: number, swings: number, keeps: number, from: number = 0): readonly (readonly [number, number])[] {
  return Array.from({ length: swings * 2 + 1 }, (_, index) => [from + (period * index) / 2, index === swings * 2 ? 0 : degrees * keeps ** (index / 2) * (index % 2 === 0 ? 1 : -1)] as const);
}

const AXLES: readonly string[] = ["frontTruckFrontAxle", "frontTruckRearAxle", "rearTruckFrontAxle", "rearTruckRearAxle"];
const carriage = () => placed(AutoMovieArchetypeRailCarriage.create({ location: STAGE_LOCATION, id: "carriage", seatHeight: 0.45 }));
const lift = () => placed(AutoMovieArchetypeElevator.create({ location: STAGE_LOCATION, id: "lift", mass: 750, wall: 0.05, leaf: 0.03 }, 1));
const cabin = () => placed(AutoMovieArchetypeCableCar.create({ location: STAGE_LOCATION, id: "cabin", ...AutoMovieArchetypeCableCar.REFERENCE }), 4);

const MOVES: Readonly<Record<string, movedCase.IRow>> = {
  "lift-doors": { make: lift, marks: [{ at: 0 }], lasts: 6, keys: { leftDoor: [[0.5, 0], [2, 0.4], [4, 0.4], [5.6, 0]], rightDoor: [[0.5, 0], [2, 0.4], [4, 0.4], [5.6, 0]] } },
  "lift-rises": { make: lift, marks: [{ at: 0 }, { at: 1 }, { at: 2, y: 0.6 }, { at: 6, y: 5.4 }, { at: 7, y: 6 }, { at: 7.5, y: 6 }] },
  "train-leaves": { make: carriage, marks: [{ at: 0 }, { at: 2 }, { at: 6, z: 8 }, { at: 10, z: 32 }], rolls: AXLES, keys: { door: [[0.2, 0.6], [1.6, 0]] } },
  "train-arrives": { make: carriage, marks: [{ at: 0 }, { at: 3, z: 27 }, { at: 8, z: 48 }, { at: 10, z: 48 }], rolls: AXLES, keys: { door: [[8.4, 0], [9.8, 0.6]] } },
  "train-passes": { make: carriage, marks: [{ at: 0 }, { at: 4, z: 80 }], rolls: AXLES },
  // The cabin hangs behind as the rope starts and swings out while it goes on.
  "cable-car": { make: cabin, marks: [{ at: 0 }, { at: 2, y: 0.8, z: 4 }, { at: 8, y: 8, z: 40 }], keys: { hanger: [[0, 0], [1, 5], [3, -4], [5, 2], [7, -1], [8, 0]] } },
  "hammock-swings": { make: () => standing(AutoMovieArchetypeHammock.create({ location: STAGE_LOCATION, id: "hammock", ...AutoMovieArchetypeHammock.REFERENCE })), marks: [{ at: 0 }], lasts: 8, keys: { hanger: dying(25, 2, 4, 0.7) } },
  "pogo-stick": {
    make: () => placed(AutoMovieArchetypePogoStick.create({ location: STAGE_LOCATION, id: "pogo", ...AutoMovieArchetypePogoStick.REFERENCE })),
    marks: [0, 1, 2, 3].flatMap((hop) => [{ at: hop }, { at: hop + 0.25, y: -0.08 }, { at: hop + 0.4 }, { at: hop + 0.7, y: 0.25 }]).concat({ at: 4 }),
    keys: { tip: [0, 1, 2, 3].flatMap((hop): readonly (readonly [number, number])[] => [[hop, 0], [hop + 0.25, 0.08], [hop + 0.4, 0]]) },
  },
  "clock-runs": { make: () => standing(AutoMovieArchetypeWallClock.create({ location: STAGE_LOCATION, id: "clock", ...AutoMovieArchetypeWallClock.REFERENCE })), marks: [{ at: 0 }], lasts: 5, turns: { secondHand: 6 } },
};

/** Chosen sizes of a playground, metres and kilograms. */
const SWING = {
  pivot: 2.4, clearance: 0.4, seatWidth: 0.45, seatDepth: 0.17, grip: 0.6, sideAllowance: 0.3, postDiameter: 0.08, beamDiameter: 0.1, seatMass: 4, mass: 100, thickness: 0.03, chainDiameter: 0.02, gripLength: 0.2,
} as const;
const SEESAW = {
  pivot: 0.55, length: 3, mass: 36, beamMass: 32, beamWidth: 0.12, beamDepth: 0.08, postWidth: 0.2, seatWidth: 0.3, seatDepth: 0.3, seatThickness: 0.04, handleRise: 0.45, handleInset: 0.15, handleDiameter: 0.03, gripOffset: 0.12, gripLength: 0.1,
} as const;
const ROUNDABOUT = { height: 0.2, radius: 1.5, mass: 55, discMass: 235, spindleRadius: 0.06, deck: 0.03, inboard: 0.1, barHeight: 0.8, barDiameter: 0.03, gripLength: 0.2 } as const;
