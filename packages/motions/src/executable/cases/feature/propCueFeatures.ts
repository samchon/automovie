import { AutoMovieArchetypeMotorcycle } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IPropCueStage {
  cup?: IAutoMovieModelDeclaration;
  motorcycle?: Omit<AutoMovieArchetypeMotorcycle.IMotorcycleParams, "location" | "kind" | "id"> & {
    seed?: number;
  };
  mount?: Omit<NonNullable<AutoMovieMotionHumanScene.IDisplay["mount"]>, "seat">;
  fall?: Pick<Extract<AutoMovieMotionHumanScene.IResponse["response"], { type: "fall" }>, "seated" | "roll">;
}

/**
 * A held prop is brought to its display pose on the accent and returned, and
 * the second actor's response starts at that accent.
 */
export function propCueFeatures(stage: IPropCueStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "scene-prop-cue-fall",
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 29, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 1.2, y: 0, z: 1.5 }, yaw: 180 },
      ],
      get props() {
        return [heldCup(need(stage.cup, "Prop cue needs a cup model declaration with a handle site."))];
      },
      composition: composed(stage),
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
    mountedDisplay(stage),
  ];
}

/**
 * A rider with one hand on the motorcycle shows the prop in the other on the
 * accent and keeps hold of it.
 */
function mountedDisplay(stage: IPropCueStage): IMotionFeatureCase {
  const seat = AutoMovieMotionHumanObject.prepareSeat("bike", "seat");
  const mountTiming = need(stage.mount, "Mounted display needs authored mount descent, forward, settle and hold.");
  const shown = AutoMovieMotionHumanScene.mountedPropDisplay(
    AutoMovieMotionHumanChain.subject("a"),
    {
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 74, column: 7 },
      mount: { ...mountTiming, seat },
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
          rotation: IDENTITY,
        },
        approach: 1,
        hold: 1,
        recover: 1,
      },
    },
  );
  return {
    name: "scene-mounted-prop-display",
    location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 98, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get placement(): NonNullable<IMotionFeatureCase["placement"]> {
      const cup = need(stage.cup, "Mounted display needs a cup model declaration with a handle site.");
      const spec = need(
        stage.motorcycle,
        "Mounted display needs motorcycle peg, grip, footrest, seat and fork measurements.",
      );
      const { seed, ...rest } = spec;
      const location = { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 108, column: 7 };
      const model = AutoMovieArchetypeMotorcycle.create(
        { ...rest, kind: "motorcycle", id: "bike", location },
        seed,
      );
      return {
        model,
        site: "seat",
        place: (seatPoint) => ({
          performers: [
            // Beside the seat, so the sit does not reach along the bike for it.
            { subject: "a", body: "m-average", at: { x: 0.25, y: 0, z: seatPoint.z } },
          ],
          props: [
            AutoMovieMotionHumanObject.prop({
              id: "bike",
              location,
              subject: model,
              frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
            }),
            heldCup(cup),
          ],
        }),
      };
    },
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
function heldCup(subject: IAutoMovieModelDeclaration) {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "cup",
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 159, column: 7 },
      subject,
      frame: { position: { x: -0.2, y: 1, z: 0.2 }, rotation: IDENTITY },
    }),
    held: { subject: "a", side: "right" as const, site: "handle" },
  };
}

function composed(stage: IPropCueStage): IMotionFeatureCase["composition"] {
  const fall = need(stage.fall, "Prop-cue fall needs authored seated and roll durations.");
  return AutoMovieMotionHumanScene.propCueResponse(
    AutoMovieMotionHumanChain.subject("a"),
    AutoMovieMotionHumanChain.subject("b"),
    {
      location: { file: "packages/motions/src/executable/cases/feature/propCueFeatures.ts", line: 173, column: 7 },
      anchor: "show",
      display: {
        prop: "cup",
        hand: "right",
        pose: {
          position: { x: -0.2, y: 1.3, z: 0.4 },
          rotation: IDENTITY,
        },
        approach: 1,
        hold: 1,
        recover: 1,
      },
      response: { type: "fall", ...fall, hold: 0.5 },
    },
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
