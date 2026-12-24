import {
  AutoMovieArchetypeBag, AutoMovieArchetypePram, AutoMovieArchetypeRailCarriage, AutoMovieArchetypeShoppingTrolley, AutoMovieArchetypeTransitBus,
} from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation, IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionPerformance, IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanTransit as Transit } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { at, fixture, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/transitFixtures.ts", line: 1, column: 1,
};

/** A step into a train, a braking bus that itself stands, a trailed suitcase, a trolley round a bend and the brake of a pram. */
export function transitFixtures(): readonly MotionFixture[] {
  const platform: IAutoMovieRigidTransform = at(0, -AutoMovieArchetypeRailCarriage.REFERENCE.floor, 2.095, 90);
  return [
    work({
      props: [
        { ...fixture("carriage", AutoMovieArchetypeRailCarriage.create({ location: LOCATION, id: "carriage", seatHeight: 0.45 }), platform), travels: { door: 0.6 } },
        fixture("platform", AutoMovieArchetypeRailCarriage.createPlatform({ location: LOCATION, id: "platform" }), platform),
      ],
      play: act("boardAndAlightTransit", {
        vehicleType: "rail", lift: 0.08, seconds: { step: 0.55, settle: 0.5 },
        steps: [
          { side: "left", to: world(0.1, 0, 0.26) }, { side: "right", to: world(-0.1, 0, 0.75) },
          { side: "left", to: world(0.1, 0, 1.2) }, { side: "right", to: world(-0.1, 0, 1.2) },
        ],
        looks: [{ target: world(0, 0, 0.46), recruit: "head", from: 1, until: 2 }],
      }),
    }),
    work({
      props: [fixture("bus", AutoMovieArchetypeTransitBus.create({
        location: LOCATION, id: "bus", aisleWidth: 0.86, standingFittings: { straps: 6 },
      }), at(-0.06, -FLOOR, -0.95))],
      play: act("standRideWithStrapOrPole", {
        vehicle: "bus", support: { site: "strapHandle4", hand: "left" }, way: 0, lift: 0.04, moves: Transit.RIDES.brakingJolt,
        stance: [{ side: "left", to: inBus(0.24, 1.2, 0) }, { side: "right", to: inBus(-0.12, 0.8, -15) }],
        seconds: { step: 0.5, settle: 0.6, letGo: 0.6 },
      }),
    }),
    work({
      props: [suitcase()],
      play: act("rollAndLiftSuitcase", {
        mode: "extendAndRoll", suitcase: "suitcase", hand: "right", wheelStyle: "twoWheelTilt", travel: 0.43, draw: 0.7, rolling: tilted(-0.3, -0.82, 40),
        resistance: { type: "weight", load: 0, coefficient: 0.02 }, route: { target: world(0, 0, 3), arrivalFacing: "path" },
        seconds: { reach: 0.9, tilt: 0.7, settle: 0.6 },
      }),
    }),
    work({
      props: [loose("trolley", AutoMovieArchetypeShoppingTrolley.create({ location: LOCATION, id: "trolley" }, 1), at(0, 0, 0.85))],
      play: act("pushStrollerOrCart", {
        mode: "steer", carrier: "trolley", handles: { left: "leftHandle", right: "rightHandle" },
        resistance: { type: "weight", load: 10, coefficient: 0.02 }, settle: 0.5,
        route: { target: world(1.6, 0, 2.6), via: [world(0, 0, 2)], arrivalFacing: "path" },
      }),
    }),
    work({
      props: [loose("pram", AutoMovieArchetypePram.create({
        location: LOCATION, id: "pram", clearance: 0.25, depth: 0.25, floor: 0.04, reach: 0.3, grip: 0.03,
        brake: { travel: 25, pedalLength: 0.1, pedalWidth: 0.08 },
      }, 1), at(0, 0, 0.95))],
      play: act("pushStrollerOrCart", {
        mode: "parkingBrake", carrier: "pram", foot: "right", handles: { left: "handle" }, travel: 25, seconds: { step: 0.6, press: 0.3, hold: 0.3 },
      }),
    }),
  ];
}

/** The height of the floor of the bus over the road: 14 inches. */
const FLOOR = 14 * 0.0254;

/** A place on the floor of the bus with the toes this many degrees from its front. */
function inBus(x: number, z: number, degrees: number): IAutoMovieMotionFrameTargetOffset {
  return { type: "offset", of: siteOf("bus", "aisle"), transform: at(x, 0, z, degrees) };
}

/** A cabin case at the right of the performer, its back with the bar toward them. */
function suitcase(): IAutoMovieMotionPerformance.IProp {
  return loose("suitcase", AutoMovieArchetypeBag.create({
    location: LOCATION, id: "suitcase", kind: "suitcase", model: "lufthansa", pull: "pull100", load: 6, mass: 2.5, handleDiameter: 0.025,
    wheels: { diameter: 0.05, width: 0.02 },
  }, 1), at(-0.3, 0, -0.25, 180));
}

/** That case tilted toward the walker, on wheels of 5 cm that stand 14.5 cm from its middle. */
function tilted(x: number, z: number, degrees: number): IAutoMovieRigidTransform {
  const angle: number = degrees * Math.PI / 180;
  return at(x, 0.025 * (1 - Math.cos(angle)) + 0.145 * Math.sin(angle), z, 180, { x: 0, y: Math.cos(angle / 2), z: Math.sin(angle / 2) });
}
