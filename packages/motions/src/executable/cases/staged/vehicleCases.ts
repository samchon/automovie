import { AutoMovieArchetypeCar, AutoMovieArchetypeCart, AutoMovieArchetypeSiegeEngine } from "@automovie/archetypes";

import { EXCAVATOR } from "../../../internal/test/staging/EXCAVATOR";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { excavatorPose } from "../../../internal/test/staging/excavatorPose";
import { placeExcavator } from "../../../internal/test/staging/placeExcavator";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { here } from "../../../internal/test/here";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { AXES } from "./AXES";
import { GROUND } from "./GROUND";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { levelOf } from "./levelOf";
import { movedCase } from "./movedCase";
import { partModel } from "./partModel";
import { thingMoves } from "./thingMoves";
import { withJoints } from "./withJoints";

/**
 * Cars, carts and engines go stated ways by themselves.
 *
 * The body of a car leans and noses down because its table says so, and each wheel turns with the
 * way unless it is locked or spins. Metres, degrees and seconds are chosen.
 */
export function vehicleCases(model = partModel.from): readonly IStagedCase[] {
  return [
    ...Object.entries(DRIVES).map(([name, row]) => movedCase(`vehicle-${name}`, [{ make: () => car("car"), ...row }])),
    // Each car starts a little after the one ahead of it and keeps its distance.
    movedCase("vehicle-queue-moves-off", [0, 1, 2].map((rank) => ({ make: () => car(`car${rank}`, 0, -7 * rank), rolls: WHEELS, marks: [{ at: 0 }, { at: 0.5 + 0.9 * rank }, { at: 3 + 0.9 * rank, z: 6 }, { at: 7, z: 26 - 3 * rank }] }))),
    movedCase("vehicle-overtakes", [
      { make: () => car("slow"), rolls: WHEELS, marks: [{ at: 0 }, { at: 6, z: 48 }] },
      { make: () => car("fast", 0, -12), rolls: WHEELS, faces: "along", marks: [{ at: 0 }, { at: 1.5, x: 1.6, z: 20 }, { at: 2.5, x: 3.3, z: 35 }, { at: 4, x: 3.3, z: 57 }, { at: 5, x: 1.6, z: 73 }, { at: 6, z: 88 }] },
    ]),
    towed(model),
    movedCase("vehicle-cart-rolls-off", [{
      make: () => placeModel({ declaration: partModel("cart", AutoMovieArchetypeCart.part({ kind: "trolley", castor: "mm125" })), at: ORIGIN }), marks: [{ at: 0 }, { at: 1.5, z: 1.6 }, { at: 3, z: 2.4 }, { at: 4, z: 2.5 }],
    }]),
    movedCase("vehicle-trebuchet", [{
      make: trebuchet, marks: [{ at: 0 }], lasts: 5,
      // The pin is drawn, and the arm flies up, goes past and swings to rest. The windlass stays, for the ropes are off.
      keys: { pin: [[0, 0], [0.4, 0], [0.6, 0.12]], arm: [[0, COCKED], [0.6, COCKED], [1.5, 70], [2.5, 55], [3.5, 65], [4.7, 60]], winch: [[0, WOUND], [5, WOUND]] },
    }]),
    ...digs(),
  ];
}

/** Only the way of the car ahead is stated. A stiff bar draws the other one, whose wheels roll along. */
function towed(model: typeof partModel.from): IStagedCase {
  const [apart, far, lasts] = [8, 22, 8] as const;
  return companyCase.using("vehicle-towed", () => ({
    tug: car("tug", 0, 0, model), drawn: car("towed", 0, -apart, model),
  }), ({ tug, drawn }) => ({
    seconds: lasts + 0.2, persons: [], things: () => [tug, drawn],
    does: () => [
      ...thingMoves({ thing: tug, rolls: WHEELS, marks: [{ at: 0 }, { at: 1 }, { at: 4, z: 6 }, { at: lasts, z: far }] }),
      AutoMovieMotionTravel.tow({
        id: "bar draws", location: here(), from: STAGE_START, by: levelOf(tug, { z: -apart }), at: levelOf(drawn), rolls: { on: GROUND_TOP, treads: WHEELS.map((wheel) => onPart("towed", `${wheel}#tread`)) }, lasts: null,
      }),
      bodySeen.moved(onPart("towed"), STAGE_START.id, at(STAGE_START.id, lasts), { least: far - 0.1, most: far + 0.1 }, AXES.ahead),
    ],
  }));
}

/** Degrees of the arm that is wound down to its catch, and of the windlass, which has turned fifteen times as far. */
const COCKED: number = -32;
const WOUND: number = -15 * COCKED;

/** A trebuchet whose arm waits on its pin. */
function trebuchet(): IPlacedModel {
  return withJoints(placeModel({ declaration: partModel("siegeEngine", AutoMovieArchetypeSiegeEngine.part({ kind: "trebuchet", cocked: -COCKED, armMass: 450, frameWidth: 2, winchRadius: 0.4, winchRatio: 15, kg: 6000 })), at: ORIGIN, fixed: true }), [{ of: "arm", value: COCKED }, { of: "winch", value: WOUND }]);
}

function car(id: string, x: number = 0, z: number = 0, model = partModel.from): IPlacedModel {
  return placeModel({
    declaration: model(id, AutoMovieArchetypeCar.part, {
      kind: "sedan", drive: "left", cockpit: { transmission: "automatic", start: "button", parkingBrake: "lever" },
      steeringDiameter: 0.37, steeringAngle: 22, pedalTravel: 0.05, bonnetSwing: 52, recline: 28, bumpTravel: 0.075, droopTravel: 0.08, seatHeight: 0.28, hipAboveSeat: 0.0975,
      pedalPlane: 60, seatAft: 0.85, frontOverhang: 0.9, steeringRatio: 16, lockTurns: 2.4, bootSwing: 90, wheelDiameter: 0.632,
    }), at: { x, y: 0, z },
  });
}

const FRONT: readonly string[] = ["frontLeftSpin", "frontRightSpin"];
const REAR: readonly string[] = ["rearLeftSpin", "rearRightSpin"];
const WHEELS: readonly string[] = [...FRONT, ...REAR];

const DRIVES: Readonly<Record<string, Omit<movedCase.IRow, "make">>> = {
  "moves-off": { rolls: WHEELS, marks: [{ at: 0 }, { at: 0.5 }, { at: 1.2, z: 0.7, pitch: 1.2 }, { at: 3, z: 8, pitch: 1 }, { at: 6, z: 32 }] },
  "stops": { rolls: WHEELS, marks: [{ at: 0 }, { at: 2, z: 28 }, { at: 3, z: 39, pitch: -1.5 }, { at: 5, z: 48, pitch: -1.5 }, { at: 5.4, z: 48, pitch: 0.4 }, { at: 6, z: 48 }] },
  // The body rolls out of the bend while the wheel is over.
  "turns-left": {
    rolls: WHEELS, keys: { wheel: [[0, 0], [1.5, 180], [4.5, 180], [6, 0]] },
    marks: [{ at: 0 }, { at: 1, z: 7 }, { at: 2, x: 0.9, z: 13.8, yaw: 15, roll: 2 }, { at: 3, x: 4.4, z: 19.8, yaw: 45, roll: 3 }, { at: 4, x: 10.4, z: 23.3, yaw: 75, roll: 2 }, { at: 5, x: 17.2, z: 24.2, yaw: 90 }, { at: 6, x: 24.2, z: 24.2, yaw: 90 }],
  },
  "reverses": { rolls: WHEELS, marks: [{ at: 0 }, { at: 1 }, { at: 4, z: -6 }, { at: 6, z: -8 }] },
  // Locked wheels stand still while the car slides on.
  "skids": { marks: [{ at: 0, pitch: -2 }, { at: 1, x: 0.1, z: 13, yaw: 4, pitch: -2 }, { at: 2, x: 0.4, z: 20, yaw: 10, pitch: -2 }, { at: 2.7, x: 0.5, z: 21.5, yaw: 12, pitch: -1 }, { at: 3.2, x: 0.5, z: 21.5, yaw: 12 }] },
  "handbrake-turn": {
    rolls: FRONT, keys: { wheel: [[0, 0], [0.8, 220], [2.4, 220], [3, 0]] },
    marks: [{ at: 0 }, { at: 0.8, z: 8 }, { at: 1.4, x: 0.6, z: 12.5, yaw: 60, roll: 3 }, { at: 2, x: 1.6, z: 14.5, yaw: 130, roll: 3 }, { at: 2.7, x: 2, z: 14.8, yaw: 180 }, { at: 4, x: 2, z: 11, yaw: 180 }],
  },
  // The nose looks into the bend, the front wheels steer out of it and the driven ones spin.
  "drifts": {
    rolls: FRONT, turns: { rearLeftSpin: 3600, rearRightSpin: 3600 }, keys: { wheel: [[0, 0], [1, -200], [4, -200], [5, 0]] },
    marks: [{ at: 0 }, { at: 1, x: 0.6, z: 9.5, yaw: 40, roll: 3 }, { at: 2, x: 4, z: 18, yaw: 70, roll: 3 }, { at: 3, x: 11, z: 24, yaw: 100, roll: 3 }, { at: 4, x: 20, z: 26, yaw: 115, roll: 2 }, { at: 5, x: 29, z: 26, yaw: 90 }],
  },
  "wheels-spin": { rolls: FRONT, turns: { rearLeftSpin: 2400, rearRightSpin: 2400 }, marks: [{ at: 0 }, { at: 1, z: 0.3 }, { at: 2.5, z: 4 }] },
  "over-a-bump": { rolls: WHEELS, marks: [{ at: 0 }, { at: 1, z: 6 }, { at: 1.3, y: 0.05, z: 7.8, pitch: 1.6 }, { at: 1.8, y: 0.05, z: 10.8, pitch: -1.6 }, { at: 2.2, y: -0.02, z: 13.2, pitch: 0.4 }, { at: 3, z: 18 }] },
};

/** The bucket reaches out, digs in toward the tracks, is lifted, carried aside and emptied. */
function digs(): readonly IStagedCase[] {
  const poses = DIG.map(({ swing, teeth }) => ({ swing, ...excavatorPose(...teeth) }));
  const shown = (name: string, times: readonly number[]): IStagedCase => ({
    name,
    stage: () => {
      const body = placeExcavator({ id: "excavator", at: ORIGIN, start: DIG[0]!.teeth });
      const column = (joint: keyof typeof poses[number]) => poses.map((pose, i) => [times[i]!, pose[joint]] as const);
      const lasts = times.at(-1)!;
      return {
        seconds: lasts + 0.2, bodies: [GROUND, body], declarations: [],
        statements: [
          ...thingMoves({ thing: { body }, marks: [{ at: 0 }], lasts, keys: { swing: column("swing"), boom: column("boom"), stick: column("stick"), bucket: column("bucket") } }),
          // Between entry and exit at grade the teeth take a 15 to 20 cm bite of soil.
          bodySeen.past(onPart("excavator", "teeth"), GROUND_TOP, AXES.down,
            at(STAGE_START.id, (times[1]! + times[2]!) / 2), { least: 0.15, most: 0.2 }),
        ],
      };
    },
  });
  return [
    shown("vehicle-excavator-digs", DIG.map(({ at }) => at)),
    // Shortest whole milliseconds for each centred ease from rest to rest.
    // Boom, stick, bucket and swing acceleration bind first, then bucket speed.
    shown("vehicle-excavator-rated-dig", [0, 2.545, 6.624, 13.119, 16.964, 25.182]),
  ];
}

/** Where the teeth are: metres from the axis of the swing and above the ground, and the pitch of the bucket. */
const DIG: readonly { readonly at: number; readonly swing: number; readonly teeth: readonly [radius: number, height: number, pitch: number] }[] = [
  { at: 0, swing: 0, teeth: [EXCAVATOR.boom + 1.5, 1, -90] },
  { at: 2, swing: 0, teeth: [EXCAVATOR.boom + 1.5, 0, -90] },
  { at: 5, swing: 0, teeth: [EXCAVATOR.boom - 1, 0, -130] },
  { at: 7, swing: 0, teeth: [EXCAVATOR.boom - 0.5, 2, -170] },
  { at: 9.5, swing: 60, teeth: [EXCAVATOR.boom, 2.5, -170] },
  { at: 11, swing: 60, teeth: [EXCAVATOR.boom, 2.5, -80] },
];
