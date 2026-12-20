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
  mount: Pick<AutoMovieMotionHumanVehicleRiding.IMountSeated, "leave" | "transfer" | "dwell" | "lift">;
  approach: number;
}): readonly IMotionFeatureCase[] {
  const staging = () => need(input,
    "Ride needs motorcycle measurements, path length, seating phases, peg transfer times and lift, and grip approach.");
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return [{
    name: "ride-motorcycle-seated",
    location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 28, column: 5 },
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
      const { sit, mount, approach } = staging();
      const supports = {
        on: "bike", seat: "seat",
        feet: { left: "leftFootrest", right: "rightFootrest" },
      };
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "sit",
          location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 80, column: 11 },
          ...AutoMovieMotionHumanEveryday.sit({ ...sit, seat: { type: "site", entity: "bike", site: "seat" }, hold: 0.25 }),
        })
        .play({
          id: "mountSeated",
          location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 85, column: 11 },
          ...AutoMovieMotionHumanVehicleRiding.mountSeated({
            ...mount, ...supports, flanks: { left: "leftFlank", right: "rightFlank" },
          }),
        })
        .play({
          id: "rideSeated",
          location: { file: "packages/motions/src/executable/cases/feature/rideFeatures.ts", line: 92, column: 11 },
          ...AutoMovieMotionHumanVehicleRiding.rideSeated({
            ...supports,
            duration: 10,
            approach,
            posture: "astride", share: 0,
            hands: { left: "leftGrip", right: "rightGrip" },
          }),
        });
    },
    promises: [
      {
        type: "order",
        instants: [
          { type: "event", subject: "a", action: "sit", event: "end" },
          { type: "event", subject: "a", action: "mountSeated", event: "land" },
          { type: "event", subject: "a", action: "rideSeated", event: "gripsHeld" },
        ],
      },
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
