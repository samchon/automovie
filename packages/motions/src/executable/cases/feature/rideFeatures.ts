import { AutoMovieArchetypeMotorcycle } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanVehicleRiding } from "../../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A rider sits astride a motorcycle, takes both grips and goes where the
 * motorcycle goes.
 */
export function rideFeatures(input?: {
  motorcycle: Omit<AutoMovieArchetypeMotorcycle.IMotorcycleParams, "kind" | "id">;
  seed?: number;
  /** Straight leg covering the ride, metres. */
  length: number;
  sit: Pick<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "descent" | "forward" | "settle">;
  approach: number;
}): readonly IMotionFeatureCase[] {
  const staging = () => need(input,
      "Ride needs motorcycle measurements, path length, seating phases and grip approach.");
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return [{
    name: "ride-motorcycle-seated",
    location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 27, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get placement(): NonNullable<IMotionFeatureCase["placement"]> {
      const { motorcycle, seed, length } = staging();
      const model = AutoMovieArchetypeMotorcycle.create({ ...motorcycle, kind: "motorcycle", id: "bike" }, seed);
      const location = model.location;
      const reference = { type: "reference", target: "model", id: model.id, location } as const;
      const performer: IAutoMovieMotionPerformance.IPerformer = {
        id: "bike", location,
        source: {
          type: "spawn", subject: reference,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        actions: [{
          id: "departure", location,
          program: {
            type: "program", id: "ride", location,
            parameters: [{ type: "movement", name: "path" }],
            commands: [{ type: "solve", id: "pose", location, law: { type: "movement", movement: "path" } }],
            outputs: ["pose"],
          },
          bindings: [{
            type: "movement", name: "path",
            value: {
              type: "entity", model: reference, start: 0,
              course: {
                type: "trajectory",
                trajectory: {
                  start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length }],
                  time: 4.6, startSpeed: 0, acceleration: 0.6, cruise: 0.5, endSpeed: 0.5,
                },
              },
            },
          }],
        }],
      };
      return {
        model, site: "seat", rig: performer,
        place: ({ z }) => ({
          performers: [{ subject: "a", body: "m-average", at: { x: 0.25, y: 0, z } }],
        }),
      };
    },
    get composition() {
      const { sit, approach } = staging();
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "sit",
          location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 75, column: 11 },
          ...AutoMovieMotionHumanEveryday.sit({ ...sit, seat: { type: "site", entity: "bike", site: "seat" }, hold: 0.25 }),
        })
        .play({
          id: "rideSeated",
          location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 80, column: 11 },
          ...AutoMovieMotionHumanVehicleRiding.rideSeated({
            on: "bike",
            duration: 10,
            approach,
            posture: "astride", share: 0,
            seat: "seat",
            hands: { left: "leftGrip", right: "rightGrip" },
            feet: { left: "leftFootrest", right: "rightFootrest" },
          }),
        });
    },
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
  }];
}
