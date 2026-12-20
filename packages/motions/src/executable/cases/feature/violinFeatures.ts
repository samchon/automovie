import {
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeViolin,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMusic } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held bow is drawn along the outer string from its first sound to its lift,
 * with the right hand keeping the bow.
 */
export function violinFeatures(): readonly IMotionFeatureCase[] {
  return (["down", "up"] as const).map(
    (direction): IMotionFeatureCase => ({
      name: `violin-bow-${direction}`,
      location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 21, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop({
          id: "violin",
          location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 26, column: 11 },
          subject: requireArchetypeFixture(AutoMovieArchetypeViolin.create()),
          frame: { position: { x: 0.15, y: 1.42, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        }),
        {
          ...AutoMovieMotionHumanObject.prop({
            id: "bow",
            location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 34, column: 13 },
            subject: requireArchetypeFixture(
              AutoMovieArchetypeInstrument.createViolinBow(),
            ),
            frame: { position: { x: -0.2, y: 1.35, z: 0.25 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
          held: { subject: "a", side: "right", site: "grip" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "bow",
        location: { file: "packages/motions/src/executable/cases/feature/violinFeatures.ts", line: 45, column: 9 },
        ...AutoMovieMotionHumanMusic.bowViolin({
          bow: "bow",
          violin: "violin",
          string: "string1",
          direction,
        }),
      }),
      promises: [
        { type: "order", instants: ["contact", "lift"] },
        {
          type: "travel",
          point: { type: "site", prop: "bow", site: "hairFrog" },
          from: "contact",
          to: "lift",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "bow",
          open: true,
          during: { type: "at", instants: ["contact", "lift"] },
        },
      ],
    }),
  );
}
