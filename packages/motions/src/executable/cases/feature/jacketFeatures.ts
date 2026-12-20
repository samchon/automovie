import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IStage {
  mass: number;
  collar: Omit<AutoMovieMotionHumanWardrobe.IJacketOn, "prop" | "hand">;
  sleeves: Record<"left" | "right", Pick<AutoMovieMotionHumanWardrobe.IThread, "approach" | "passage" | "recover">>;
}

/**
 * A jacket laid on the collar is worn, and each arm then passes its sleeve's
 * opening and comes through.
 */
export function jacketFeatures(stage?: IStage): readonly IMotionFeatureCase[] {
  return [sleevesIn(stage)];
}

/** The first half of the gallery's wardrobe change. */
function sleevesIn(stage?: IStage): IMotionFeatureCase {
  const input = () => stage ?? DEFAULT_STAGE;
  const jacket = () => AutoMovieArchetypeStageJacket.create({
    mass: input().mass,
    location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 30, column: 5 },
    id: "jacket",
    width: 0.39,
    depth: 0.3,
    sleeveWidth: 0.19,
    sleeveLength: 0.04,
    length: 0.48,
    zipTravel: 0.15,
  });
  const at = (action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action,
  });
  return {
    name: "handling-jacket-sleeves-in",
    location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 47, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [
        AutoMovieMotionHumanObject.prop({
          id: "jacket",
          location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 53, column: 11 },
          subject: jacket(),
          frame: { position: { x: 0, y: 1.06, z: 0.24 }, rotation: AutoMovieGeometryQuaternion.identity() },
        }),
      ];
    },
    get composition() {
      const { collar, sleeves } = input();
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 64, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 69, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "jacket", handle: "hold", hand: "left", lift: 0.02, reach: 0.45, gripClosed: 0.12, liftOff: 0.15, lifted: 0.3 }),
        })
        .play({
          id: "jacketOn",
          location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 74, column: 11 },
          ...AutoMovieMotionHumanWardrobe.jacketOn({ ...collar, prop: "jacket", hand: "left" }),
        })
        .play({
          id: "right",
          location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 79, column: 11 },
          ...AutoMovieMotionHumanWardrobe.thread({ ...sleeves.right, kind: "sleeveIn", prop: "jacket", side: "right" }),
        })
        .play({
          id: "left",
          location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 84, column: 11 },
          ...AutoMovieMotionHumanWardrobe.thread({ ...sleeves.left, kind: "sleeveIn", prop: "jacket", side: "left" }),
        });
    },
    promises: [
      {
        type: "order",
        instants: [
          at("jacketOn", "jacketWorn"),
          at("right", "sleeveOpening"),
          at("right", "sleeveClear"),
          at("left", "sleeveOpening"),
          at("left", "sleeveClear"),
        ],
      },
      ...(["right", "left"] as const).map((side) => ({
        type: "travel" as const,
        point: {
          type: "joint" as const,
          subject: "a",
          bone: `${side}Hand` as const,
        },
        from: at(side, "sleeveOpening"),
        to: at(side, "sleeveClear"),
        measure: "distance" as const,
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      })),
    ],
  };
}

const DEFAULT_STAGE: IStage = {
  mass: 0.46,
  collar: {
    seat: {
      type: "offset",
      of: { type: "link", link: "chest" },
      transform: { position: { x: 0, y: 0.16, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    },
    setback: 0.04,
    retreat: 0.08,
    approach: 0.5,
    recover: 0.45,
  },
  sleeves: {
    left: { approach: 0.4, passage: 0.6, recover: 0.4 },
    right: { approach: 0.4, passage: 0.6, recover: 0.4 },
  },
};
