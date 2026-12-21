import { AutoMovieArchetypeFingerRing } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IRingStage {
  ring?: Omit<AutoMovieArchetypeFingerRing.IParams, "location" | "id"> & { seed?: number };
  present?: Omit<Parameters<typeof AutoMovieMotionHumanWardrobe.presentHand>[0], "hold">;
  slip?: Omit<Parameters<typeof AutoMovieMotionHumanWardrobe.slipRing>[0], "prop" | "partner">;
}

/**
 * A held ring is slid onto the ring finger of a partner's presented left hand
 * and stays on that finger.
 */
export function ringFeatures(stage: IRingStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "dress-slip-ring",
      location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 23, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
      ],
      get props() {
        const { seed, ...rest } = stage.ring ?? DEFAULT_RING;
        const location = { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 31, column: 9 };
        return [
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "ring",
              location,
              subject: AutoMovieArchetypeFingerRing.create({ ...rest, id: "ring", location }, seed),
              frame: { position: { x: 0, y: 1, z: 0.2 }, rotation: IDENTITY },
            }),
            held: { subject: "a", side: "right" as const, site: "hold" },
          },
        ];
      },
      get composition() {
        const present = stage.present ?? DEFAULT_PRESENT;
        const slip = stage.slip ?? DEFAULT_SLIP;
        return [
          AutoMovieMotionHumanChain.subject("b").play({
            id: "present",
            location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 46, column: 11 },
            ...AutoMovieMotionHumanWardrobe.presentHand({ ...present, hold: 6 }),
          }),
          AutoMovieMotionHumanChain.subject("a").play({
            id: "slip",
            location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 51, column: 11 },
            ...AutoMovieMotionHumanWardrobe.slipRing({ ...slip, prop: "ring", partner: "b" }),
          }),
        ];
      },
      promises: [
        { type: "order", instants: ["ready", "strokeEnd"] },
        {
          // Worn, the ring goes down with the hand the partner takes back.
          type: "travel",
          point: { type: "site", prop: "ring", site: "wear" },
          from: "strokeEnd",
          to: { type: "film", bound: "end" },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          type: "contact",
          part: "rightHand",
          with: "ring",
          open: true,
          during: { type: "at", instants: ["ready"] },
        },
      ],
    },
  ];
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const DEFAULT_RING: NonNullable<IRingStage["ring"]> = {
  wire: 0.002,
  mass: 0.004,
  seed: 1,
};

const DEFAULT_PRESENT: NonNullable<IRingStage["present"]> = {
  side: "left",
  approach: 0.45,
  recover: 0.45,
  target: {
    type: "world",
    transform: { position: { x: 0, y: 1.05, z: 0.3 }, rotation: IDENTITY },
  },
};

const DEFAULT_SLIP: NonNullable<IRingStage["slip"]> = {
  side: "right",
  hand: "left",
  finger: "ring",
  approach: 0.45,
  align: 0.35,
  stroke: 0.4,
  withdraw: 0.35,
  recover: 0.45,
  setback: 0.02,
  retreat: 0.04,
  share: 0.4,
  supportShare: 0.6,
  ready: {
    type: "offset",
    of: { type: "link", entity: "b", link: "leftRingDistal" },
    transform: { position: { x: 0, y: 0.03, z: 0 }, rotation: IDENTITY },
  },
};
