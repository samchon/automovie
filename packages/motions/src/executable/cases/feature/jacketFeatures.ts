import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { here } from "../../../internal/test/here";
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
    location: here(),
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
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [
        AutoMovieMotionHumanObject.prop({
          id: "jacket",
          location: here(),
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
          location: here(),
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: here(),
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "jacket", handle: "hold", hand: "left", lift: 0.02, reach: 0.45, gripClosed: 0.12, liftOff: 0.15, lifted: 0.3 }),
        })
        .play({
          id: "jacketOn",
          location: here(),
          ...AutoMovieMotionHumanWardrobe.jacketOn({ ...collar, prop: "jacket", hand: "left" }),
        })
        .play({
          id: "right",
          location: here(),
          ...AutoMovieMotionHumanWardrobe.thread({ ...sleeves.right, kind: "sleeveIn", prop: "jacket", side: "right" }),
        })
        .play({
          id: "left",
          location: here(),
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
      {
        // The collar's socket stays where the hand laid it, 16 cm above the chest's joint.
        type: "apart",
        a: { type: "site", prop: "jacket", site: "wear" },
        b: { type: "joint", subject: "a", bone: "chest" },
        during: { type: "at", instants: [at("jacketOn", "jacketWorn"), { type: "film", bound: "end" }] },
        maximum: 0.17,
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
