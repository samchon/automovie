import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held prop is brought to its display pose on the accent and returned, and
 * the second actor's response starts at that accent.
 */
export function propCueFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "scene-prop-cue-fall",
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 1.2, y: 0, z: 1.5 }, yaw: 180 },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "cup",
            requireArchetypeFixture(
              AutoMovieArchetypePourVessel.create({ kind: "cup", id: "cup" }),
            ),
            { at: { x: -0.2, y: 1, z: 0.2 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "handle" },
        },
      ],
      composition: composed(),
      promises: [
        {
          type: "order",
          instants: ["accent", "restore"],
        },
        {
          // The accent carries the prop away from where it was held.
          type: "travel",
          point: { type: "site", prop: "cup", site: "handle" },
          from: { type: "film", bound: "start" },
          to: "accent",
          minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        {
          // The responder is down only after the accent.
          type: "travel",
          point: { type: "joint", subject: "b", bone: "hips" },
          from: "accent",
          to: { type: "film", bound: "end" },
          measure: "height",
          maximum: -AutoMovieCoreFilmTolerance.REFINEMENT,
        },
      ],
    },
  ];
}

function composed(): IMotionFeatureCase["composition"] {
  const result = AutoMovieMotionHumanScene.propCueResponse(
    AutoMovieMotionHumanChain.subject("a"),
    AutoMovieMotionHumanChain.subject("b"),
    {
      anchor: "show",
      display: {
        prop: "cup",
        hand: "right",
        pose: {
          position: { x: -0.2, y: 1.3, z: 0.4 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        approach: 1,
        hold: 1,
        recover: 1,
      },
      response: { type: "fall", hold: 0.5 },
    },
  );
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.value;
}
