import { AutoMovieArchetypeCar, AutoMovieArchetypeSeatbeltTongue } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCar } from "../../../templates/carrier/AutoMovieMotionHumanCar";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import { socialActCase } from "./socialActCase";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/internal/cockpitCaseCar.ts", line: 1, column: 1,
};

/** A sedan with a cockpit at the origin, facing +Z and driven from the left, with one front door open. */
export function cockpitCaseCar(
  start: "key" | "button" = "key", door: "driver" | "passenger" = "driver",
): IAutoMovieMotionPerformance.IProp {
  return {
    ...socialActCase.fixture("car", AutoMovieArchetypeCar.create({
      location: LOCATION, id: "car", kind: "sedan", drive: "left",
      cockpit: { transmission: "automatic", start, parkingBrake: "lever" },
      steeringDiameter: 0.37, steeringAngle: 22, pedalTravel: 0.05, bonnetSwing: 52, recline: 28,
      bumpTravel: 0.075, droopTravel: 0.08, seatHeight: 0.28, hipAboveSeat: 0.0975, pedalPlane: 60,
      seatAft: 0.85, frontOverhang: 0.9, steeringRatio: 16, lockTurns: 2.4, bootSwing: 90, wheelDiameter: 0.632,
      measurements: { corolla: { height: 1.445, mass: 1360 }, camry: { length: 4.9, mass: 1580 } },
    }, 1), socialActCase.at(0, 0, 0)),
    // A key that hangs down turns clockwise from here to the starter.
    travels: { [`${door}Door`]: 50, ...(start === "key" ? { ignition: 80 } : {}) },
  };
}

/** Companions of {@link cockpitCaseCar}: who gets in, what they play for it and the tongue of the driver's belt. */
export namespace cockpitCaseCar {
  /** Someone in the opening of a front door with their back to the seat. */
  export function outside(door: "driver" | "passenger"): IMotionFeatureCase.IPerformer {
    const left: boolean = door === "driver";
    return { subject: "a", body: "m-average", at: { x: left ? 0.75 : -0.75, y: 0, z: -0.2 }, yaw: left ? 90 : -90 };
  }

  /** Get in through the open door. */
  export function entry(door: "driver" | "passenger" = "driver"): IAutoMovieMotionHumanPlay {
    return AutoMovieMotionHumanCar.getIn({
      seat: AutoMovieMotionHumanObject.prepareSeat("car", `${door}Seat`),
      approach: socialActCase.siteOf("car", `${door}Seat`),
      through: AutoMovieMotionHumanObject.aperture("car", `${door}Aperture`),
      gap: 0.02, settling: 0.25, transfer: 1.8, swing: 1, hold: 0.5,
    });
  }

  /** The tongue of the driver's belt at its rest below the guide. */
  export function tongue(): IAutoMovieMotionPerformance.IProp {
    return {
      ...socialActCase.loose("tongue", AutoMovieArchetypeSeatbeltTongue.create({
        location: LOCATION, id: "tongue", ...AutoMovieArchetypeSeatbeltTongue.REFERENCE,
      }, 1), socialActCase.at(0, 0, 0)),
      // The slot, 29 mm above the origin of the tongue, is on the rest and looks out of it.
      mounted: {
        prop: "car", point: "driverSeatbeltTongue",
        offset: { position: { x: -0.029, y: 0, z: 0 }, rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } },
      },
    };
  }
}
