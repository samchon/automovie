import { AutoMovieArchetypeFingerRing } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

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
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "ring",
            requireArchetypeFixture(AutoMovieArchetypeFingerRing.create()),
            { at: { x: 0, y: 1, z: 0.2 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "hold" },
        },
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("b").play({
            name: "present",
            template: AutoMovieMotionHumanWardrobe.presentHand,
            params: { hold: 6 },
          }).node,
          AutoMovieMotionHumanChain.subject("a").play({
            name: "slip",
            template: AutoMovieMotionHumanWardrobe.slipRing,
            params: { prop: "ring", partner: "b" },
          }).node,
        ],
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
