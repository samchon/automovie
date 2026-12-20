import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieKinematicsScheduleCut } from "@automovie/kinematics";
import {
  AutoMovieArchetypeHighJump,
  AutoMovieArchetypeLandingMat,
} from "@automovie/archetypes";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** A high jumper flies off the run-up, lands and sinks the mat. */
export function sportFieldFeatures(): readonly IMotionFeatureCase[] {
  return [highJump()];
}

/** The curved run-up and the flop of the gallery's high jump. */
function highJump(): IMotionFeatureCase {
  const bar = AutoMovieArchetypeHighJump.create({
      location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 22, column: 7 },
      kind: "highJump",
      id: "bar",
      height: 1.4,
    });
  const mat = AutoMovieArchetypeLandingMat.create({ location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 27, column: 53 }, kind: "highJump", id: "mat" });
  const at = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "fosburyFlop",
  });
  return {
    name: "sport-high-jump",
    location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 36, column: 5 },
    performers: [
      {
        subject: "a",
        body: "f-average",
        at: { x: -4, y: 0, z: -1.5 },
        yaw: 90,
      },
    ],
    props: [
      AutoMovieMotionHumanObject.prop({
        id: "bar",
        location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 48, column: 9 },
        subject: bar,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
        fixed: true,
      }),
      AutoMovieMotionHumanObject.prop({
        id: "mat",
        location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 55, column: 9 },
        subject: mat,
        frame: { position: { x: 2.2, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
      }),
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "run",
        location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 63, column: 9 },
        ...AutoMovieMotionHumanGait.run({
          to: { x: -0.62, y: 0, z: 0.3 },
          via: [
            { x: -3.2, y: 0, z: -1.25 },
            { x: -2.1, y: 0, z: -0.86 },
            { x: -1.35, y: 0, z: -0.28 },
          ],
          pace: "run",
        }),
      })
      .until(
        AutoMovieKinematicsScheduleCut.normalize({
          type: "event",
          event: "rightHeelStrike2",
        }),
      )
      .play({
        id: "fosburyFlop",
        location: { file: "packages/motions/src/executable/cases/feature/sportFieldFeatures.ts", line: 82, column: 9 },
        ...AutoMovieMotionHumanSport.fosburyFlop({
          takeoffFoot: "right",
          push: 0.16,
          velocity: { x: 3.8, y: 4.6, z: 0.15 },
          twists: 0.5,
          bar: "bar",
          mat: { type: "site", entity: "mat", site: "surface" },
          frequency: 5,
          travel: 0.3,
          absorb: 0.45,
        }),
      }),
    promises: [
      { type: "order", instants: [at("flight"), at("touchdown")] },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: at("flight"),
        to: at("touchdown"),
        measure: "floor",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: { type: "site", prop: "mat", site: "surface" },
        from: at("flight"),
        to: { type: "film", bound: "end" },
        measure: "distance",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}
