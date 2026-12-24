import {
  AutoMovieArchetypeBag, AutoMovieArchetypeDrinkware, AutoMovieArchetypeElevator, AutoMovieArchetypeKerb, AutoMovieArchetypeOverheadBin,
  AutoMovieArchetypePram, AutoMovieArchetypeRailCarriage, AutoMovieArchetypeShoppingTrolley, AutoMovieArchetypeTransitBus,
} from "@automovie/archetypes";
import type {
  AutoMovieHumanSide, IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionPerformance, IAutoMovieRigidTransform,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanCarrier as Carrier } from "../../../templates/carrier/AutoMovieMotionHumanCarrier";
import { AutoMovieMotionHumanTransit as Transit } from "../../../templates/carrier/AutoMovieMotionHumanTransit";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, owns, point, region, siteAt, still, TOP, UP, workCase, X } from "./workCase";

type Prop = IAutoMovieMotionPerformance.IProp;

const { at, fixture, loose, siteOf, world } = socialActCase;

const LOCATION = here();

/** Passengers, their luggage, a pram and a trolley. None has been played yet. */
export function transitFeatures(): readonly IMotionFeatureCase[] {
  return [bus(), train(), lift(), ride(), trail(), spin(), stow(), hoist(), steer(), shelf(), kerb(), brake()];
}

const sole = (side: AutoMovieHumanSide) => region(side === "left" ? "soleLeft" : "soleRight");

const BUS = { location: LOCATION, id: "bus", aisleWidth: 0.86, fareReader: true, standingFittings: { straps: 6 } } as const;

/** A place on the floor of the bus, with the toes this many degrees from its front, positive toward its street side. */
const inBus = (x: number, z: number, degrees: number): IAutoMovieMotionFrameTargetOffset => ({
  type: "offset", of: siteOf("bus", "aisle"), transform: at(x, 0, z, degrees),
});

/** Up through the front door, the palm on the reader, and round to the back along the aisle. */
const BOARDING = {
  vehicleType: "bus", lift: 0.42, seconds: { step: 0.6, settle: 0.4 },
  steps: [
    { side: "right", to: inBus(-1.05, 5.15, 90) }, { side: "left", to: inBus(-0.72, 4.95, 90) }, { side: "right", to: inBus(-0.72, 5.15, 90) },
    { side: "left", to: inBus(-0.3, 4.85, 135) }, { side: "right", to: inBus(0.1, 4.6, 180) }, { side: "left", to: inBus(-0.1, 4.15, 180) },
    { side: "right", to: inBus(0.1, 4.15, 180) },
  ],
  fare: { by: "palm", hand: "right", reader: siteOf("bus", "fareReader"), after: 3, reach: 0.6, dwell: 0.3 },
  rail: { prop: "bus", site: "frontGrabRail", hand: "left", from: 1, until: 3 },
} as const satisfies Transit.IBus;

/** Every foot is at its place as its step lands, and only then is it asked for. */
const placed = (steps: readonly { readonly side: AutoMovieHumanSide }[], ends: readonly [number, number, number][]): readonly IMotionFeaturePromise[] =>
  ends.map(([k, x, z]): IMotionFeaturePromise => ({
    type: "meet", a: sole(steps[k - 1]!.side), b: point(x, 0, z), during: actingAt(`step${k}`), on: "floor",
  }));

function bus(): IMotionFeatureCase {
  // The curb side faces the passenger, with the edge of the front doorway 45 cm ahead.
  const AT = { x: 5.05, z: 1.745 } as const;
  return workCase({
    name: "transit-board-bus", play: Transit.boardAndAlightTransit(BOARDING),
    props: [{ ...fixture("bus", AutoMovieArchetypeTransitBus.create(BUS), at(AT.x, 0, AT.z, -90)), travels: { frontDoor: 0.45 } }],
    promises: [
      actingOrder("step1", "step2", "step3", "tapped", "step4", "step7"),
      ...placed(BOARDING.steps, [[1, AT.x - 5.15, AT.z - 1.05], [3, AT.x - 5.15, AT.z - 0.72], [7, AT.x - 4.15, AT.z + 0.1]]),
      { type: "travel", point: region("soleRight"), from: actingEvent("start"), to: actingEvent("step1"), measure: "height", minimum: 0.35, maximum: 0.36 },
      { type: "meet", a: region("palmRight"), b: siteAt("bus", "fareReader"), during: actingAt("tapped") },
      { type: "contact", part: "leftHand", with: "bus", open: true, during: actingDuring("step1", "step3") },
      { type: "contact", part: "leftHand", with: "bus", open: false, during: actingAt("step4") },
    ],
  });
}

/** One look down, one foot over the gap, and in. */
const ACROSS = {
  vehicleType: "rail", lift: 0.08, seconds: { step: 0.55, settle: 0.5 },
  steps: [
    { side: "left", to: world(0.1, 0, 0.26) }, { side: "right", to: world(-0.1, 0, 0.75) },
    { side: "left", to: world(0.1, 0, 1.2) }, { side: "right", to: world(-0.1, 0, 1.2) },
  ],
  looks: [{ target: world(0, 0, 0.46), recruit: "head", from: 1, until: 2 }],
} as const satisfies Transit.IRail;

/** The platform and the floor of the carriage are at the height of the performer's feet, and the gap runs from 42 to 50 cm ahead. */
function train(): IMotionFeatureCase {
  const frame: IAutoMovieRigidTransform = at(0, -AutoMovieArchetypeRailCarriage.REFERENCE.floor, 2.095, 90);
  return workCase({
    name: "transit-board-train", play: Transit.boardAndAlightTransit(ACROSS),
    props: [
      { ...fixture("carriage", AutoMovieArchetypeRailCarriage.create({ location: LOCATION, id: "carriage", seatHeight: 0.45 }), frame), travels: { door: 0.6 } },
      fixture("platform", AutoMovieArchetypeRailCarriage.createPlatform({ location: LOCATION, id: "platform" }), frame),
    ],
    promises: [
      actingOrder("step1", "step2", "step3", "step4"), ...placed(ACROSS.steps, [[1, 0.1, 0.26], [2, -0.1, 0.75], [3, 0.1, 1.2], [4, -0.1, 1.2]]),
      { type: "past", point: region("soleLeft"), of: point(0, 0, 0.42), along: AHEAD, during: actingAt("step1"), maximum: 0 },
      { type: "past", point: region("soleRight"), of: point(0, 0, 0.5), along: AHEAD, during: actingAt("step2"), minimum: 0 },
    ],
  });
}

const button = (name: string, hand: AutoMovieHumanSide) => ({
  prop: "lift", button: name, hand, travel: 0.003, seconds: { reach: 0.8, press: 0.25, withdraw: 0.6 },
});

/** The call button, the door, four steps in with a turn to the right, and the third floor. */
const LIFT = {
  vehicleType: "elevator", lift: 0.05, seconds: { step: 0.6, settle: 0.4 },
  call: button("call", "right"), floor: button("floorButton3", "left"),
  doors: { prop: "lift", leaves: [{ articulation: "leftDoor", travel: 0.525 }, { articulation: "rightDoor", travel: 0.525 }], wait: 0.8, open: 1.6, shut: true },
  steps: [
    { side: "right", to: world(-0.1, 0, 0.45) }, { side: "left", to: world(0.1, 0, 0.95) }, { side: "right", to: world(-0.22, 0, 1.25, -90) },
    { side: "left", to: world(-0.3, 0, 1.47, -90) }, { side: "right", to: world(-0.25, 0, 1.35, 180) }, { side: "left", to: world(-0.45, 0, 1.35, 180) },
  ],
} as const satisfies Transit.IElevator;

function lift(): IMotionFeatureCase {
  return workCase({
    name: "transit-ride-lift", play: Transit.boardAndAlightTransit(LIFT),
    props: [fixture("lift", AutoMovieArchetypeElevator.create({
      location: LOCATION, id: "lift", wall: 0.05, leaf: 0.03, mass: 900, width: 2.03, depth: 1.37, returnDepth: 1.295, door: 1.05, callHeight: 1.05,
      car: "2200", doorway: "2100", panel: { floors: 5, lowest: 1, pitch: 0.07, button: 0.035, travel: 0.003 },
    }), at(0, 0, 0.7, 180))],
    promises: [
      actingOrder("call1", "doorsOpening", "entering", "step2", "step6", "floor1"),
      { type: "meet", a: region("indexTipRight"), b: siteAt("lift", "call"), during: actingAt("call1") },
      { type: "meet", a: region("indexTipLeft"), b: siteAt("lift", "floorButton3"), during: actingAt("floor1") },
      ...placed(LIFT.steps, [[2, 0.1, 0.95], [5, -0.25, 1.35], [6, -0.45, 1.35]]),
      // The passenger faces the door they came in by, so the right foot is where the left one was on the way in.
      { type: "past", point: region("soleRight"), of: region("soleLeft"), along: X, during: actingAt("step6"), minimum: 0.15 },
    ],
  });
}

/** The fourth strap, a stance with one foot ahead, and the lean of a passenger who faces the front as the bus brakes. */
const RIDING = {
  vehicle: "bus", support: { site: "strapHandle4", hand: "left" }, way: 0, lift: 0.04, moves: Transit.RIDES.brakingJolt,
  stance: [{ side: "left", to: inBus(0.24, 1.2, 0) }, { side: "right", to: inBus(-0.12, 0.8, -15) }],
  seconds: { step: 0.5, settle: 0.6, letGo: 0.6 },
} as const satisfies Transit.IStandRide;

function ride(): IMotionFeatureCase {
  const model = AutoMovieArchetypeTransitBus.create(BUS);
  const reference = { type: "reference", target: "model", id: model.id, location: LOCATION } as const;
  const rig: IAutoMovieMotionPerformance.IPerformer = {
    id: "bus", location: LOCATION, source: { type: "spawn", subject: reference, frame: at(0, 0, 0) },
    actions: [{
      id: "drives", location: LOCATION,
      program: {
        type: "program", id: "drive", location: LOCATION, parameters: [{ type: "movement", name: "path" }],
        commands: [{ type: "solve", id: "pose", location: LOCATION, law: { type: "movement", movement: "path" } }], outputs: ["pose"],
      },
      // It rolls on evenly for the stance and stops hard in the second of the jolt.
      bindings: [{ type: "movement", name: "path", value: { type: "entity", model: reference, course: { type: "trajectory", trajectory: {
        start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 5.6 }],
        time: 0, startSpeed: 2.4, acceleration: 0.5, deceleration: 2, cruise: 2.4, endSpeed: 0,
      } } } }],
    }],
  };
  const onBus = (side: AutoMovieHumanSide): IMotionFeaturePromise => ({
    type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", with: "bus", open: true, during: actingDuring("stance2", "end"),
  });
  return {
    ...workCase({
      name: "transit-stand-in-bus", play: Transit.standRideWithStrapOrPole(RIDING),
      promises: [
        actingOrder("stance1", "stance2", "jolt", "joltFull", "joltEased", "halt", "haltOver", "letGo"),
        gripsOn("left", "bus", "strapHandle4", "stance2", "letGo"), onBus("left"), onBus("right"),
        // The trunk goes back against the way of the bus as it brakes.
        { type: "past", point: region("sternum"), of: region("hipLeft"), along: AHEAD, during: actingAt("joltFull"), maximum: 0.05 },
      ],
    }),
    placement: { model, site: "aisle", rig, place: ({ y }) => ({ performers: [{ subject: "a", body: "m-average", at: { x: 0.06, y, z: 0.95 } }] }) },
  };
}

const CASE = { height: 0.55, width: 0.4, depth: 0.23 } as const;

/** Metres the bar comes out of a cabin case, whose bar is 2 cm above the top when it is in. */
const DRAWN = 1 - CASE.height - 0.02;

const suitcase = (frame: IAutoMovieRigidTransform, drawn: number = 0): Prop => ({
  ...loose("suitcase", AutoMovieArchetypeBag.create({
    location: LOCATION, id: "suitcase", kind: "suitcase", model: "lufthansa", pull: "pull100", load: 6, mass: 2.5, handleDiameter: 0.025,
    hoist: true, wheels: { diameter: 0.05, width: 0.02 },
  }, 1), frame),
  ...(drawn === 0 ? {} : { travels: { telescope: drawn } }),
});

/** How far its two wheels stand from its middle, on the side of the bar. */
const WHEEL = { radius: 0.025, back: CASE.depth / 2 + 0.03 } as const;

/** Tilted toward a walker by so many degrees, on its wheels, with the back to them. */
function tilted(x: number, z: number, degrees: number): IAutoMovieRigidTransform {
  const angle: number = degrees * Math.PI / 180;
  const y: number = WHEEL.radius * (1 - Math.cos(angle)) + WHEEL.back * Math.sin(angle);
  // Turned about and then tilted: one half turn about an axis between the two.
  return at(x, y, z, 180, { x: 0, y: Math.cos(angle / 2), z: Math.sin(angle / 2) });
}

const ROLL = { suitcase: "suitcase", hand: "right", resistance: { type: "weight", load: 0, coefficient: 0.02 } } as const;

/** The bar out, the case over on its wheels, and three metres with it behind. */
const TRAILING = {
  mode: "extendAndRoll", ...ROLL, wheelStyle: "twoWheelTilt", travel: DRAWN, draw: 0.7, rolling: tilted(-0.3, -0.82, 40),
  route: { target: world(0, 0, 3), arrivalFacing: "path" }, seconds: { reach: 0.9, tilt: 0.7, settle: 0.6 },
} as const satisfies Transit.IExtendAndRoll;

function trail(): IMotionFeatureCase {
  return workCase({
    name: "transit-trail-suitcase", props: [suitcase(at(-0.3, 0, -0.25, 180))], play: Transit.rollAndLiftSuitcase(TRAILING),
    promises: [
      actingOrder("pullHeld", "extended", "rolling", "stopped"), gripsOn("right", "suitcase", "pull", "pullHeld", "end"),
      goesTo("suitcase", "pull", "pullHeld", "extended", UP, DRAWN - 0.005), still("suitcase", "handle", "start", "extended"),
      goesTo("suitcase", "handle", "rolling", "stopped", AHEAD, 2.8),
      // It stays behind the heels.
      ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
        type: "past", point: siteAt("suitcase", "handle"), of: sole(side), along: AHEAD, during: actingAt("stopped"), maximum: -0.15,
      })),
    ],
  });
}

/** Upright at the side on four wheels, with a lift of the wrist over a sill. */
const SPINNING = {
  mode: "rollOnly", ...ROLL, wheelStyle: "fourWheelSpinner", rolling: at(-0.42, 0, 0.1), bumps: [{ name: "sill", after: 1.2, lift: 0.03, seconds: 0.25 }],
  route: { target: world(0, 0, 3), arrivalFacing: "path" }, seconds: { reach: 0.8, tilt: 0.3, settle: 0.5 },
} as const satisfies Transit.IRollSuitcase;

function spin(): IMotionFeatureCase {
  return workCase({
    name: "transit-roll-spinner", props: [suitcase(at(-0.42, 0, 0.1), DRAWN)], play: Transit.rollAndLiftSuitcase(SPINNING),
    promises: [
      actingOrder("pullHeld", "rolling", "sill", "sillUp", "sillDown", "stopped"), gripsOn("right", "suitcase", "pull", "pullHeld", "end"),
      goesTo("suitcase", "handle", "sill", "sillUp", UP, 0.029), goesTo("suitcase", "handle", "sillUp", "sillDown", { ...UP, y: -1 }, 0.029),
      goesTo("suitcase", "handle", "rolling", "stopped", AHEAD, 2.8),
    ],
  });
}

const STOWING = { mode: "stowHandle", suitcase: "suitcase", hand: "right", seconds: { reach: 0.8, push: 0.5, settle: 0.2, withdraw: 0.6 } } as const;

function stow(): IMotionFeatureCase {
  return workCase({
    name: "transit-stow-suitcase-bar", props: [suitcase(at(-0.3, 0, 0.35, 180), DRAWN)], play: Transit.rollAndLiftSuitcase(STOWING),
    promises: [
      actingOrder("pullHeld", "stowed", "pullLeft"), gripsOn("right", "suitcase", "pull", "pullHeld", "stowed"),
      goesTo("suitcase", "pull", "pullHeld", "stowed", { ...UP, y: -1 }, DRAWN - 0.005), still("suitcase", "handle", "start", "end"),
    ],
  });
}

const BIN = AutoMovieArchetypeOverheadBin.REFERENCE;

/** The middle of the bin. */
const BIN_Z = 0.85;

/** The case lies on its wide back, its top toward the performer's right: the place of the middle of its base. */
const lying = (y: number, z: number) => facing(CASE.height / 2, y, z, { ...X, x: -1 }, UP);
const SHELF = BIN.mountHeight + BIN.wall + CASE.depth / 2;

/** Up before the chest, to the opening of a bin and in, with a step toward it. */
const HOISTING = {
  mode: "hoistToTarget", suitcase: "suitcase", grips: { left: "sideHandle", right: "handle" }, squat: 0.25, lean: 30, stepLift: 0.04,
  lifts: [
    { name: "chest", seconds: 1, pose: lying(1.2, 0.45), squat: 0.05 },
    { name: "opening", seconds: 0.9, pose: lying(SHELF + 0.03, 0.5), foot: { side: "right", to: world(-0.1, 0, 0.25) } },
    { name: "in", seconds: 0.8, pose: lying(SHELF, BIN_Z - BIN.depth / 2 + CASE.width / 2) },
  ],
  seconds: { reach: 0.9, release: 0.8 },
} as const satisfies Transit.IHoist;

function hoist(): IMotionFeatureCase {
  return workCase({
    name: "transit-hoist-suitcase", play: Transit.rollAndLiftSuitcase(HOISTING),
    props: [
      suitcase(at(0, 0, 0.42)),
      { ...fixture("bin", AutoMovieArchetypeOverheadBin.create({ location: LOCATION, id: "bin", ...BIN }), at(0, 0, BIN_Z, 180)), travels: { doorHinge: 100 } },
    ],
    promises: [
      actingOrder("held", "chest", "opening", "in"),
      gripsOn("left", "suitcase", "sideHandle", "held", "in"), gripsOn("right", "suitcase", "handle", "held", "in"),
      goesTo("suitcase", "handle", "held", "in", UP, 1.2), still("suitcase", "handle", "in", "end"),
      { type: "travel", point: region("hipLeft"), from: actingEvent("start"), to: actingEvent("held"), measure: "height", maximum: -0.08 },
    ],
  });
}

const trolley = (): Prop => loose("trolley", AutoMovieArchetypeShoppingTrolley.create({ location: LOCATION, id: "trolley" }, 1), at(0, 0, 0.85));
const PUSHED = { carrier: "trolley", handles: { left: "leftHandle", right: "rightHandle" }, resistance: { type: "weight", load: 10, coefficient: 0.02 } } as const;

/** Round the end of an aisle. */
const STEERING = {
  mode: "steer", ...PUSHED, settle: 0.5, route: { target: world(1.6, 0, 2.6), via: [world(0, 0, 2)], arrivalFacing: "path" },
} as const satisfies Carrier.ISteer;

function steer(): IMotionFeatureCase {
  return workCase({
    name: "transit-steer-trolley", props: [trolley()], play: Carrier.pushStrollerOrCart(STEERING),
    promises: [
      actingOrder("start", "stopped"),
      gripsOn("left", "trolley", "leftHandle", "start", "stopped"), gripsOn("right", "trolley", "rightHandle", "start", "stopped"),
      // It has come round: its basket is on the left of its handle now, which was behind it.
      { type: "past", point: siteAt("trolley", "load"), of: siteAt("trolley", "handle"), along: X, during: actingAt("stopped"), minimum: 0.15 },
    ],
  });
}

/** A bottle from the end of the bench at the left, into the basket, while the right hand steers. */
const SHOPPING = {
  mode: "steer", ...PUSHED, settle: 0.5, route: { target: world(0, 0, 3), arrivalFacing: "path" },
  pickUp: { prop: "bottle", grip: "body", side: "left", to: { type: "rest", on: siteOf("trolley", "load") }, after: 0.4, reach: 0.9, bring: 0.9, withdraw: 0.6 },
} as const satisfies Carrier.ISteer;

function shelf(): IMotionFeatureCase {
  const bottle = loose("bottle", AutoMovieArchetypeDrinkware.create({
    location: LOCATION, id: "bottle", kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 0.065, neckDiameter: 0.028, neckHeight: 0.03, mass: 0.023,
  }, 1), at(0.62, TOP, 1));
  return workCase({
    name: "transit-shop-from-shelf", play: Carrier.pushStrollerOrCart(SHOPPING),
    props: [{ ...BENCH, frame: at(1, 0, 1.2, 90) }, bottle, trolley()],
    promises: [
      actingOrder("reaching", "itemTaken", "itemPlaced", "rollingOn", "stopped"),
      gripsOn("right", "trolley", "rightHandle", "start", "stopped"), gripsOn("left", "bottle", "body", "itemTaken", "itemPlaced"),
      owns("bottle", actingDuring("itemTaken", "itemPlaced")), goesTo("trolley", "handle", "start", "stopped", AHEAD, 2.8),
    ],
  });
}

/**
 * Figures of the pram: how far its axles are from its middle, which its length
 * leaves of the bar's reach and half thickness and a front wheel's radius, the
 * radius of a rear wheel, and the kerb.
 */
const AXLE = (36.6 * 0.0254 - 0.3 - 0.03 / 2 - AutoMovieArchetypePram.WHEEL.front) / 2;
const REAR = AutoMovieArchetypePram.WHEEL.rear;
const KERB = { height: 0.1, face: 1.6 } as const;

/** Where the pram's rear axle stands at the start. */
const START = 0.635;

const pram = (): Prop => loose("pram", AutoMovieArchetypePram.create({
  location: LOCATION, id: "pram", clearance: 0.25, depth: 0.25, floor: 0.04, reach: 0.3, grip: 0.03, brake: { travel: 25, pedalLength: 0.1, pedalWidth: 0.08 },
}, 1), at(0, 0, START + AXLE));

/** The pram with its rear axle at a place over the road, its front wheels up by so many degrees. */
function pitched(z: number, up: number, degrees: number): IAutoMovieRigidTransform {
  const angle: number = degrees * Math.PI / 180;
  return at(
    0, up + REAR - REAR * Math.cos(angle) + AXLE * Math.sin(angle), z + REAR * Math.sin(angle) + AXLE * Math.cos(angle), -degrees, X,
  );
}

/** Degrees the pram stands at with its front wheels on the kerb and its rear ones on the road. */
const SLOPE = Math.asin(KERB.height / (2 * AXLE)) * 180 / Math.PI;

/** The left foot tips the pram by its rear axle; it rolls on, comes down on the kerb and is lifted after. */
const MOUNTING = {
  mode: "kerbMount", carrier: "pram", handles: { right: "handle" }, resistance: { type: "weight", load: 8, coefficient: 0.02 },
  lift: 0.12, settle: 0.5,
  moves: [
    { name: "footed", seconds: 0.6, pose: pitched(START, 0, 0), foot: { side: "left", to: siteOf("pram", "axleStep"), point: "ball" } },
    { name: "tipped", seconds: 0.6, pose: pitched(START, 0, 14) },
    { name: "over", seconds: 0.8, pose: pitched(START + 0.5, 0, 14), foot: { side: "left", to: world(0.1, 0, 0.35) } },
    { name: "down", seconds: 0.5, pose: pitched(START + 0.5, 0, SLOPE), foot: { side: "right", to: world(-0.1, 0, 0.6) } },
    { name: "lifted", seconds: 0.6, pose: pitched(START + 0.62, KERB.height + 0.03, 0) },
    { name: "up", seconds: 0.8, pose: pitched(START + 1.05, KERB.height, 0), foot: { side: "left", to: world(0.1, 0, 0.95) } },
  ],
} as const satisfies Carrier.IKerbMount;

function kerb(): IMotionFeatureCase {
  return workCase({
    name: "transit-pram-up-kerb", play: Carrier.pushStrollerOrCart(MOUNTING),
    // The back of the kerb is at its origin and its face looks at the pram.
    props: [pram(), fixture("kerb", AutoMovieArchetypeKerb.create({ location: LOCATION, id: "kerb", kind: "step", height: KERB.height, depth: 1.2, length: 1.6, mass: 300 }, 1), at(0, 0, KERB.face + 1.2, 180))],
    promises: [
      actingOrder("footed", "tipped", "over", "down", "lifted", "up"), gripsOn("right", "pram", "handle", "start", "up"),
      { type: "contact", part: "leftFoot", with: "pram", open: true, during: actingDuring("footed", "tipped") },
      // The handle goes down as the front comes up, and the whole pram ends a kerb higher.
      goesTo("pram", "handle", "footed", "tipped", { ...UP, y: -1 }, 0.1),
      { type: "travel", point: siteAt("pram", "handle"), from: actingEvent("start"), to: actingEvent("up"), measure: "height", minimum: 0.098, maximum: 0.102 },
      goesTo("pram", "handle", "start", "up", AHEAD, 1),
    ],
  });
}

const BRAKING = {
  mode: "parkingBrake", carrier: "pram", foot: "right", handles: { left: "handle" }, travel: 25, seconds: { step: 0.6, press: 0.3, hold: 0.3 },
} as const satisfies Carrier.IParkingBrake;

function brake(): IMotionFeatureCase {
  return workCase({
    name: "transit-brake-pram", props: [pram()], play: Carrier.pushStrollerOrCart(BRAKING),
    promises: [
      actingOrder("onPedal", "braked", "leaving"), { type: "contact", part: "rightFoot", with: "pram", open: true, during: actingDuring("onPedal", "leaving") },
      goesTo("pram", "brakePedal", "onPedal", "braked", { ...UP, y: -1 }, 0.015), still("pram", "brakePedal", "braked", "end"),
      still("pram", "handle", "start", "end"), gripsOn("left", "pram", "handle", "onPedal", "end"),
    ],
  });
}
