import { AutoMovieArchetypeFingerRing } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held ring is slid onto the ring finger of a partner's presented left hand
 * and stays on that finger.
 */
export function ringFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "dress-slip-ring",
      location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 18, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop({
            id: "ring",
            location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 27, column: 13 },
            subject: requireArchetypeFixture(AutoMovieArchetypeFingerRing.create()),
            frame: { position: { x: 0, y: 1, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
          held: { subject: "a", side: "right", site: "hold" },
        },
      ],
      composition: [
        AutoMovieMotionHumanChain.subject("b").play({
          id: "present",
          location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 37, column: 11 },
          ...AutoMovieMotionHumanWardrobe.presentHand({ hold: 6 }),
        }),
        AutoMovieMotionHumanChain.subject("a").play({
          id: "slip",
          location: { file: "packages/motions/src/executable/cases/feature/ringFeatures.ts", line: 42, column: 11 },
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
