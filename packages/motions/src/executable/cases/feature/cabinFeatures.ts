import type { AutoMovieHumanSide, IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { drivenBeat } from "../../../internal/work/drivenBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCar as Car } from "../../../templates/carrier/AutoMovieMotionHumanCar";
import { AutoMovieMotionHumanVehicleCabin as Cabin } from "../../../templates/carrier/AutoMovieMotionHumanVehicleCabin";
import { cockpitCaseCar } from "../internal/cockpitCaseCar";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder, actingRises } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, goesTo, gripsOn, region, siteAt, still, UP, X } from "./workCase";

const { outside, entry, tongue } = cockpitCaseCar;
const { siteOf } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/cabinFeatures.ts", line: 22, column: 7,
};

const RIGHTWARD = { x: -1, y: 0, z: 0 } as const;

/** The driver's seat of a parked car, with the soles where getting in leaves them. */
const SITTING = {
  car: "car", seat: { site: siteOf("car", "driverSeat"), share: 0 },
  feet: { left: siteOf("car", "driverLeftRest"), right: siteOf("car", "accelerator") },
} as const satisfies Cabin.ISitting;

/** People who get out of a car, buckle up, start it and steer it. None has been played yet. */
export function cabinFeatures(): readonly IMotionFeatureCase[] {
  return [...exits(), ...belts(), ...controls(), ...steering()];
}

interface IRide {
  readonly name: string;
  readonly play: IAutoMovieMotionHumanPlay;
  readonly promises: readonly IMotionFeaturePromise[];
  readonly before?: readonly IAutoMovieMotionHumanPlay[];
  readonly start?: "key" | "button";
  readonly door?: "driver" | "passenger";
  readonly belt?: boolean;
}

/** Someone gets in by the open door, plays what comes before and then the act. */
function ridden({ name, play, promises, before = [], start, door = "driver", belt = false }: IRide): IMotionFeatureCase {
  return {
    name, location: LOCATION, promises, performers: [outside(door)],
    props: [cockpitCaseCar(start, door), ...(belt ? [tongue()] : [])],
    composition: before.reduce(
      (track, previous, i) => track.play({ id: `before${i + 1}`, location: LOCATION, ...previous }),
      AutoMovieMotionHumanChain.subject("a").play({ id: "getIn", location: LOCATION, ...entry(door) }),
    ).play({ id: "act", location: LOCATION, ...play }),
  };
}

function exits(): readonly IMotionFeatureCase[] {
  return [exit("driver", {
    stance: { left: outsideOf("driver", 1.35, -0.3, AHEAD), right: outsideOf("driver", 1.15, -0.3, AHEAD) },
    hand: "left", seconds: { step: 0.6, reach: 0.5, swing: 0.7, settle: 0.15, withdraw: 0.5 },
  }), exit("passenger")];
}

/** The door the person got in by is pulled shut, then they leave by it. */
function exit(door: "driver" | "passenger", close?: Car.IShutting): IMotionFeatureCase {
  const side: AutoMovieHumanSide = door === "driver" ? "left" : "right";
  const out = door === "driver" ? X : RIGHTWARD;
  const x: number = 0.98 * out.x;
  const latch: string = `${door}InteriorDoorLatch`;
  // The foot of the side the door is on stands toward the rear.
  const [left, right] = door === "driver" ? [-0.12, 0.12] : [0.12, -0.12];
  return ridden({
    name: `cabin-exit-${door}`, door,
    before: [workPlay({
      name: "pullShut",
      beats: [drivenBeat({
        name: "door", prop: "car", articulation: `${door}Door`, handle: latch, hand: side, reach: 0.7,
        travels: [{ name: "shut", travel: "rest", seconds: 0.7 }], settle: 0.15, withdraw: 0.5,
      }, "start", "end")],
    })],
    play: Car.getOut({
      car: "car", door, side, ...Car.EXIT,
      stance: { left: outsideOf(door, x, left, out), right: outsideOf(door, x, right, out) },
      // The other palm presses on the front of the cushion.
      brace: {
        [side === "left" ? "right" : "left"]: {
          type: "proportional", of: siteOf("car", `${door}Seat`), axes: "of", z: { metres: 0.2 },
        },
      },
      ...(close === undefined ? {} : { close }),
    }),
    promises: [
      actingOrder(
        "latchHeld", "unlatched", "pushed", "opened", "leadPlanted", "planted", "braced", "lifted", "cleared", "upright",
        ...(close === undefined ? [] : ["leadStepped", "stepped", "doorHeld", "doorShut", "doorLeft"]),
      ),
      gripsOn(side, "car", latch, "latchHeld", "unlatched"),
      goesTo("car", `${door}DoorHandle`, "unlatched", "opened", out, 0.5),
      actingRises("sternum", "lifted", "upright", { minimum: 0.3 }),
      {
        type: "past", point: region("sternum"), of: siteAt("car", `${door}Seat`), along: out,
        during: actingAt("upright"), minimum: 0.4,
      },
      ...(close === undefined ? [] : [
        gripsOn(close.hand, "car", `${door}DoorHandle`, "doorHeld", "doorShut"),
        goesTo("car", `${door}DoorHandle`, "doorHeld", "doorShut", { x: -out.x, y: 0, z: 0 }, 0.5),
      ]),
      { type: "end", base: "standing" },
    ],
  });
}

/** A place on the ground, so far beside the car's middle and along it from the seat, that looks one way. */
function outsideOf(door: "driver" | "passenger", x: number, z: number, front: typeof X | typeof AHEAD | typeof RIGHTWARD): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional", of: socialActCase.world(0, 0, 0), x: { metres: x }, y: { metres: 0 },
    z: { from: siteOf("car", `${door}Seat`), metres: z }, facing: { y: UP, z: front },
  };
}

function belts(): readonly IMotionFeatureCase[] {
  const belt = { ...SITTING, ...Cabin.BELT, belt: "driver", tongue: "tongue" } as const;
  const fasten = Cabin.seatbeltFastenUnfasten({ ...belt, action: "fasten" });
  const across: IMotionFeaturePromise = {
    type: "past", point: siteAt("tongue", "tip"), of: region("sternum"), along: AHEAD, during: actingAt("crossed"), minimum: 0.03,
  };
  return [
    ridden({
      name: "cabin-belt-fasten", belt: true, play: fasten,
      promises: [
        actingOrder("tongueTaken", "crossed", "aligned", "tonguePlaced"),
        gripsOn("right", "tongue", "grip", "tongueTaken", "tonguePlaced"), across,
        { type: "meet", a: siteAt("tongue", "tip"), b: siteAt("car", "driverSeatbeltBuckle"), during: actingAt("tonguePlaced") },
        still("tongue", "tip", "tonguePlaced", "end"),
        { type: "end", base: "seated" },
      ],
    }),
    ridden({
      name: "cabin-belt-unfasten", belt: true, before: [fasten],
      play: Cabin.seatbeltFastenUnfasten({ ...belt, action: "unfasten" }),
      promises: [
        actingOrder("pressed", "freed", "crossed", "stowed"),
        { type: "meet", a: region("thumbPadLeft"), b: siteAt("car", "driverSeatbeltRelease"), during: actingDuring("pressed", "freed") },
        goesTo("tongue", "tip", "pressed", "freed", undefined, 0.03), across,
        { type: "meet", a: siteAt("tongue", "slot"), b: siteAt("car", "driverSeatbeltTongue"), during: actingAt("stowed") },
        { type: "end", base: "seated" },
      ],
    }),
  ];
}

function controls(): readonly IMotionFeatureCase[] {
  const { ignitionKey, pushStart, honkTap, signalUp, brakeOn, brakeOff } = Cabin.CONTROLS;
  const right = { ...SITTING, hand: "right", wheel: "leftSteeringGrip" } as const;
  const braked = goesTo("car", "brakePedal", "footed", "braked", undefined, 0.02);
  const engage = Cabin.ignitionAndControls({ ...right, ...brakeOn });
  return [
    ridden({
      name: "cabin-start-key", play: Cabin.ignitionAndControls({ ...right, ...ignitionKey }),
      promises: [
        actingOrder("footed", "braked", "keyHeld", "cranked", "running", "keyLeft", "started", "lifted"), braked,
        gripsOn("right", "car", "ignition", "keyHeld", "keyLeft"),
        gripsOn("left", "car", "leftSteeringGrip", "footed", "end"),
        still("car", "brakePedal", "braked", "started"),
      ],
    }),
    ridden({
      name: "cabin-start-button", start: "button", play: Cabin.ignitionAndControls({ ...right, ...pushStart }),
      promises: [
        actingOrder("footed", "braked", "button1", "button1Up", "started", "lifted"), braked,
        { type: "meet", a: region("indexTipRight"), b: siteAt("car", "startButton"), during: actingDuring("button1", "button1Up") },
      ],
    }),
    ridden({
      name: "cabin-honk", play: Cabin.ignitionAndControls({ ...right, ...honkTap }),
      promises: [
        actingOrder("touched", "honked", "honkedEnd", "released"),
        { type: "meet", a: region("thumbPadRight"), b: siteAt("car", "hornPad"), during: actingDuring("touched", "released") },
        goesTo("car", "hornPad", "touched", "honked", undefined, 0.003),
        gripsOn("left", "car", "leftSteeringGrip", "touched", "end"),
      ],
    }),
    ridden({
      name: "cabin-signal-up",
      play: Cabin.ignitionAndControls({ ...SITTING, hand: "left", wheel: "rightSteeringGrip", ...signalUp }),
      promises: [
        actingOrder("stalkHeld", "signalled", "stalkLeft"),
        gripsOn("left", "car", "turnSignalGrip", "stalkHeld", "stalkLeft"),
        goesTo("car", "turnSignalGrip", "stalkHeld", "signalled", UP, 0.01),
      ],
    }),
    ridden({
      name: "cabin-parking-brake-on", play: engage,
      promises: [
        actingOrder("leverHeld", "set", "leverLeft"),
        gripsOn("right", "car", "parkingBrakeGrip", "leverHeld", "leverLeft"),
        goesTo("car", "parkingBrakeGrip", "leverHeld", "set", UP, 0.05), still("car", "parkingBrakeGrip", "set", "end"),
      ],
    }),
    ridden({
      name: "cabin-parking-brake-off", before: [engage], play: Cabin.ignitionAndControls({ ...right, ...brakeOff }),
      promises: [
        actingOrder("leverHeld", "set", "leverLeft"),
        goesTo("car", "parkingBrakeGrip", "leverHeld", "set", { x: 0, y: -1, z: 0 }, 0.05),
      ],
    }),
  ];
}

function steering(): readonly IMotionFeatureCase[] {
  const { hands } = Cabin.REVERSING;
  return [
    ridden({
      name: "cabin-steer-hand-over-hand",
      play: Cabin.steerAndDrive({
        ...SITTING, ...Cabin.HAND_OVER_HAND,
        // The right foot eases off the accelerator and brakes into the turn.
        soles: { right: [{ pedal: "brakePedal", time: "turnIn", until: "round" }] },
        pedals: {
          brakePedal: [
            { time: "turnIn", travel: 0 }, { time: "cross", travel: 0.02, stop: true }, { time: "pull", travel: 0.02, stop: true },
            { time: "round", travel: 0 },
          ],
        },
        looks: [{ target: { type: "proportional", of: { type: "root", entity: "car" }, axes: "of", x: { metres: 5 }, y: { metres: 1.1 }, z: { metres: 8 } }, start: "turnIn", end: "round", recruit: "head" }],
      }),
      promises: [
        actingOrder("turnIn", "cross", "pull", "round"),
        gripsOn("left", "car", "leftSteeringGrip", "turnIn", "cross"),
        gripsOn("right", "car", "rightSteeringGrip", "turnIn", "pull"),
        // A turn to the left takes the left grip down and the right one over the top.
        goesTo("car", "leftSteeringGrip", "turnIn", "cross", { x: 0, y: -1, z: 0 }, 0.05),
        goesTo("car", "rightSteeringGrip", "turnIn", "pull", X, 0.15),
        goesTo("car", "brakePedal", "turnIn", "cross", undefined, 0.015),
        { type: "end", base: "seated" },
      ],
    }),
    ridden({
      name: "cabin-reverse",
      play: Cabin.steerAndDrive({
        ...SITTING, ...Cabin.REVERSING,
        hands: { ...hands, right: [{ on: { type: "rest", target: siteOf("car", "passengerSeatBackTop") }, time: "backing", until: "facing" }] },
        looks: [{ target: BEHIND, start: "start", end: "facing", recruit: "head" }],
      }),
      promises: [
        actingOrder("backing", "straighten", "facing"),
        gripsOn("left", "car", "topSteeringGrip", "backing", "end"),
        { type: "meet", a: region("palmRight"), b: siteAt("car", "passengerSeatBackTop"), during: actingDuring("backing", "facing") },
        { type: "aim", bone: "head", at: { type: "world", point: { x: 0, y: 1.1, z: -5 } }, during: actingAt("straighten"), maximum: 60 },
        { type: "last", from: actingEvent("backing"), to: actingEvent("facing"), minimum: 2.5 },
      ],
    }),
  ];
}

/** The middle of the lane behind the car, through its rear window. */
const BEHIND: IAutoMovieMotionFrameTarget = {
  type: "proportional", of: { type: "root", entity: "car" }, axes: "of", y: { metres: 1.1 }, z: { metres: -5 },
};
