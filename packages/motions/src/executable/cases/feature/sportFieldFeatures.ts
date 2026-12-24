import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeHighJump,
  AutoMovieArchetypeLandingMat,
} from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanPace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IHighJumpStage {
  bar?: Omit<AutoMovieArchetypeHighJump.IParams, "height" | "kind" | "id"> & { seed?: number };
  mat?: Omit<AutoMovieArchetypeLandingMat.IParams, "kind" | "id"> & { seed?: number };
  arch?: AutoMovieMotionHumanSport.IFosburyFlop["arch"];
}

/** Metres of the bar over the ground. */
const BAR = 1.4;

/** A high jumper flies off the run-up, lands and sinks the mat. */
export function sportFieldFeatures(stage: IHighJumpStage = {}): readonly IMotionFeatureCase[] {
  return [highJump(stage)];
}

/** The curved run-up and the flop of the gallery's high jump. */
function highJump(stage: IHighJumpStage): IMotionFeatureCase {
  const at = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "fosburyFlop",
  });
  return {
    name: "sport-high-jump",
    location: here(),
    performers: [
      {
        subject: "a",
        body: "f-average",
        at: { x: -4, y: 0, z: -1.5 },
        yaw: 90,
      },
    ],
    get props() {
      if (!stage.bar || !stage.mat)
        throw new MissingMotionFeatureInput("High jump needs bar and mat dimensions, densities and masses.");
      const { seed: barSeed, ...bar } = stage.bar;
      const { seed: matSeed, ...mat } = stage.mat;
      return [
        AutoMovieMotionHumanObject.prop({
          id: "bar",
          location: here(),
          subject: AutoMovieArchetypeHighJump.create({ ...bar, kind: "highJump", id: "bar", height: BAR }, barSeed),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
          fixed: true,
        }),
        AutoMovieMotionHumanObject.prop({
          id: "mat",
          location: here(),
          subject: AutoMovieArchetypeLandingMat.create({ ...mat, kind: "highJump", id: "mat" }, matSeed),
          frame: { position: { x: 2.2, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
        }),
      ];
    },
    get composition() {
      if (!stage.arch) throw new MissingMotionFeatureInput("Fosbury flop needs an authored back arch.");
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "run",
          location: here(),
          ...AutoMovieMotionHumanGait.run({
            to: { x: -0.62, y: 0, z: 0.3 },
            via: [
              { x: -3.2, y: 0, z: -1.25 },
              { x: -2.1, y: 0, z: -0.86 },
              { x: -1.35, y: 0, z: -0.28 },
            ],
            pace: AutoMovieMotionHumanPace.RUN,
          }),
        })
        .until({
          type: "instant", performer: "a", anchor: "run", calls: [], iterations: [], name: "rightHeelStrike2",
        })
        .play({
          id: "fosburyFlop",
          location: here(),
          ...AutoMovieMotionHumanSport.fosburyFlop({
            takeoffFoot: "right",
            push: 0.16,
            velocity: { x: 3.8, y: 4.6, z: 0.15 },
            twists: 0.5,
            arch: stage.arch,
            bar: "bar",
            mat: { type: "site", entity: "mat", site: "surface" },
            frequency: 5,
            travel: 0.3,
            absorb: 0.45,
          }),
        });
    },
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
      // The hips go over the bar with the back to it, and the back comes down first.
      {
        type: "past", point: { type: "joint", subject: "a", bone: "hips" },
        of: { type: "world", point: { x: 0, y: BAR, z: 0 } }, along: { x: 0, y: 1, z: 0 }, minimum: 0,
        during: { type: "at", instants: [{ type: "share", from: at("flight"), to: at("touchdown"), share: 0.5 }] },
      },
      {
        type: "faces", point: { type: "region", subject: "a", region: "sternum" }, toward: { x: 0, y: 1, z: 0 }, maximum: 60,
        during: { type: "at", instants: [at("touchdown")] },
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
