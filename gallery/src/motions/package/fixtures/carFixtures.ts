import { AutoMovieArchetypeCar, AutoMovieArchetypeSeatbeltTongue } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanObject, AutoMovieMotionHumanVehicleCabin as Cabin } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, person }: typeof SceneBuild = SceneBuild;
const { at, fixture, loose, siteOf }: typeof MotionFixture = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/carFixtures.ts", line: 1, column: 1,
};

/** The driver's seat, with the soles where getting in leaves them. */
const SITTING = {
  car: "car", seat: { site: siteOf("car", "driverSeat"), share: 0 },
  feet: { left: siteOf("car", "driverLeftRest"), right: siteOf("car", "accelerator") },
} as const satisfies Cabin.ISitting;

/** The driver gets in and then buckles up, starts the engine or steers. */
export function carFixtures(): readonly MotionFixture[] {
  return [
    driven(act("seatbeltFastenUnfasten", { ...SITTING, ...Cabin.BELT, action: "fasten", belt: "driver", tongue: "tongue" })),
    driven(act("ignitionAndControls", { ...SITTING, ...Cabin.CONTROLS.ignitionKey, hand: "right", wheel: "leftSteeringGrip" })),
    driven(act("steerAndDrive", { ...SITTING, ...Cabin.HAND_OVER_HAND })),
  ];
}

/** An act of someone who stood in the open door with their back to the seat and got in. */
function driven(play: SceneBuild.Action): MotionFixture {
  const entry: SceneBuild.Action = act("getIn", {
    seat: AutoMovieMotionHumanObject.prepareSeat("car", "driverSeat"), approach: siteOf("car", "driverSeat"),
    through: AutoMovieMotionHumanObject.aperture("car", "driverAperture"),
    first: "foot", gap: 0.02, settling: 0.25, transfer: 1.8, swing: 1, hold: 0.5,
  });
  return { name: play.name, performers: [person("a", "m1", 0.75, -0.2, 90, [entry, play])], props: [car(), tongue()] };
}

/** A sedan with the driver's door open and the key hanging down in its lock. */
function car(): IAutoMovieMotionPerformance.IProp {
  return {
    ...fixture("car", AutoMovieArchetypeCar.create({
      location: LOCATION, id: "car", kind: "sedan", drive: "left",
      cockpit: { transmission: "automatic", start: "key", parkingBrake: "lever" },
      steeringDiameter: 0.37, steeringAngle: 22, pedalTravel: 0.05, bonnetSwing: 52, recline: 28,
      bumpTravel: 0.075, droopTravel: 0.08, seatHeight: 0.28, hipAboveSeat: 0.0975, pedalPlane: 60,
      seatAft: 0.85, frontOverhang: 0.9, steeringRatio: 16, lockTurns: 2.4, bootSwing: 90, wheelDiameter: 0.632,
      measurements: { corolla: { height: 1.445, mass: 1360 }, camry: { length: 4.9, mass: 1580 } },
    }, 1), at(0, 0, 0)),
    travels: { driverDoor: 65, ignition: 80 },
  };
}

/** The tongue of the driver's belt, its slot on the rest below the guide. */
function tongue(): IAutoMovieMotionPerformance.IProp {
  return {
    ...loose("tongue", AutoMovieArchetypeSeatbeltTongue.create({
      location: LOCATION, id: "tongue", ...AutoMovieArchetypeSeatbeltTongue.REFERENCE,
    }, 1), at(0, 0, 0)),
    mounted: {
      prop: "car", point: "driverSeatbeltTongue",
      offset: { position: { x: -0.029, y: 0, z: 0 }, rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } },
    },
  };
}
