import { AutoMovieArchetypeMotorcycle } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanVehicleRiding } from "../../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A rider sits astride a motorcycle, takes both grips and goes where the
 * motorcycle goes.
 */
export function rideFeatures(): readonly IMotionFeatureCase[] {
  return [motorcycle()];
}

/** A motorcycle that stands while its rider mounts, then pulls away. */
function motorcycle(): IMotionFeatureCase {
  const model = AutoMovieArchetypeMotorcycle.create({ location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 21, column: 55 }, kind: "motorcycle", id: "bike" });
  const placed: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
    id: "bike",
    location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 24, column: 5 },
    subject: model,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
  // The gallery's authored departure: at 4.6 s, 0.6 m/s² up to 0.5 m/s.
  const departure: number = 4.6;
  const acceleration: number = 0.6;
  const cruise: number = 0.5;
  const ramp: number = cruise / acceleration;
  const bike: IAutoMovieMotionPerformance.IProp = {
    ...placed,
    motion: (t: number) => {
      const s: number = Math.max(0, t - departure);
      const run: number =
        s < ramp
          ? (acceleration * s * s) / 2
          : (cruise * ramp) / 2 + cruise * (s - ramp);
      return {
        position: { ...placed.frame.position, z: placed.frame.position.z + run },
        rotation: placed.frame.rotation,
      };
    },
  };
  const seat = AutoMovieMotionHumanObject.prepareSeat(model, "seat", "bike");
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: "ride-motorcycle-seated",
    location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 51, column: 5 },
    performers: [
      // Beside the seat, so the sit does not reach along the bike for it.
      {
        subject: "a",
        body: "m-average",
        at: {
          x: 0.25,
          y: 0,
          z: model.affordances.find((site) => site.id === "seat")!.frame.translation.z,
        },
      },
    ],
    props: [bike],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "sit",
        location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 68, column: 9 },
        ...AutoMovieMotionHumanEveryday.sit({ seat, hold: 0.25 }),
      })
      .play({
        id: "rideSeated",
        location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 73, column: 9 },
        ...AutoMovieMotionHumanVehicleRiding.rideSeated({
          on: "bike",
          duration: 10,
          seat: "seat",
          hands: { left: "leftGrip", right: "rightGrip" },
          feet: { left: "leftFootrest", right: "rightFootrest" },
        }),
      }),
    promises: [
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: { type: "event", subject: "a", event: "end", action: "sit" },
        to: end,
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      ...(["left", "right"] as const).map(
        (side): IMotionFeatureCase["promises"][number] => ({
          type: "meet",
          a: {
            type: "socket",
            subject: "a",
            socket: side === "left" ? "gripLeft" : "gripRight",
          },
          b: { type: "site", prop: "bike", site: `${side}Grip` },
          during: { type: "at", instants: [end] },
        }),
      ),
    ],
  };
}
