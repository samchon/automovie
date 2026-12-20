import { AutoMovieArchetypeFingerRing } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

export interface IRingStage {
  ring?: Omit<AutoMovieArchetypeFingerRing.IParams, "location" | "id"> & { seed?: number };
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
        const spec = need(stage.ring, "Slipping a ring needs wire diameter, mass and optional circumference.");
        const { seed, ...rest } = spec;
        const location = { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 31, column: 9 };
        return [
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "ring",
              location,
              subject: AutoMovieArchetypeFingerRing.create({ ...rest, id: "ring", location }, seed),
              frame: { position: { x: 0, y: 1, z: 0.2 }, rotation: IDENTITY },
            }),
            held: { subject: "a", side: "right", site: "hold" },
          },
        ];
      },
      composition: [
        AutoMovieMotionHumanChain.subject("b").play({
          id: "present",
          location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 46, column: 11 },
          ...AutoMovieMotionHumanWardrobe.presentHand({ hold: 6 }),
        }),
        AutoMovieMotionHumanChain.subject("a").play({
          id: "slip",
          location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 51, column: 11 },
          ...AutoMovieMotionHumanWardrobe.slipRing({ prop: "ring", partner: "b" }),
        }),
      ],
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
