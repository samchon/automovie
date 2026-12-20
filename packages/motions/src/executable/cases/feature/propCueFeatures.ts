import {
  AutoMovieArchetypeMotorcycle,
  AutoMovieArchetypePourVessel,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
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
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 21, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 1.2, y: 0, z: 1.5 }, yaw: 180 },
      ],
      props: [heldCup()],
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
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          // The responder is down only after the accent.
          type: "travel",
          point: { type: "joint", subject: "b", bone: "hips" },
          from: "accent",
          to: { type: "film", bound: "end" },
          measure: "height",
          maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ],
    },
    mountedDisplay(),
  ];
}

/**
 * A rider with one hand on the motorcycle shows the prop in the other on the
 * accent and keeps hold of it.
 */
function mountedDisplay(): IMotionFeatureCase {
  const model = AutoMovieArchetypeMotorcycle.create({ location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 61, column: 55 }, kind: "motorcycle", id: "bike" });
  const seat = AutoMovieMotionHumanObject.prepareSeat("bike", "seat");
  const shown = AutoMovieMotionHumanScene.mountedPropDisplay(
    AutoMovieMotionHumanChain.subject("a"),
    {
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 66, column: 7 },
      mount: { seat, hold: 0.25 },
      ride: {
        on: "bike",
        duration: 6,
        seat: "seat",
        hands: { left: "leftGrip" },
        feet: { left: "leftFootrest", right: "rightFootrest" },
      },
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
    },
  );
  return {
    name: "scene-mounted-prop-display",
    location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 90, column: 5 },
    performers: [
      // Beside the seat, so the sit does not reach along the bike for it.
      {
        subject: "a",
        body: "m-average",
        at: {
          x: 0.25,
          y: 0,
          z: model.affordances.find((site) => site.id === "seat")!.frame.translation.z,
        },
      },
    ],
    props: [
      AutoMovieMotionHumanObject.prop({
        id: "bike",
        location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 106, column: 9 },
        subject: model,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      }),
      heldCup(),
    ],
    composition: shown,
    promises: [
      { type: "order", instants: ["accent", "restore"] },
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: "cup",
        open: true,
        during: { type: "at", instants: ["accent", "restore"] },
      },
      {
        type: "contact",
        part: "leftHand",
        with: "bike",
        open: true,
        during: { type: "at", instants: ["accent"] },
      },
    ],
  };
}

/** A cup held in the actor's right hand from the film's start. */
function heldCup() {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "cup",
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 139, column: 7 },
      subject: requireArchetypeFixture(
        AutoMovieArchetypePourVessel.create({ kind: "cup", id: "cup" }),
      ),
      frame: { position: { x: -0.2, y: 1, z: 0.2 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }),
    held: { subject: "a", side: "right" as const, site: "handle" },
  };
}

function composed(): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanScene.propCueResponse(
    AutoMovieMotionHumanChain.subject("a"),
    AutoMovieMotionHumanChain.subject("b"),
    {
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 154, column: 7 },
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
}
