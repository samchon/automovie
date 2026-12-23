import {
  AutoMovieArchetypeMotorcycle,
  AutoMovieArchetypePourVessel,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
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
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 1.2, y: 0, z: 1.5 }, yaw: 180 },
      ],
      get props() {
        return [heldCup(stage.cup ?? defaultCup())];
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
          // It rests at the pose the cue states.
          type: "meet",
          a: { type: "root", subject: "cup" },
          b: { type: "world", point: DISPLAY },
          during: { type: "between", from: "accent", to: "restore" },
        },
        {
          // It ends where it was held.
          type: "travel",
          point: { type: "root", subject: "cup" },
          from: { type: "film", bound: "start" },
          to: { type: "event", subject: "a", event: "end" },
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          // The fall starts on the accent itself.
          type: "last",
          from: "accent",
          to: { type: "event", subject: "b", event: "start" },
          minimum: 0,
          maximum: 0,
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
  const mountTiming = stage.mount ?? DEFAULT_MOUNT;
  const shown = AutoMovieMotionHumanScene.mountedPropDisplay(
    AutoMovieMotionHumanChain.subject("a"),
    {
      location: here(),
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
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get placement(): NonNullable<IMotionFeatureCase["placement"]> {
      const cup = stage.cup ?? defaultCup();
      const { seed, ...rest } = stage.motorcycle ?? DEFAULT_MOTORCYCLE;
      const location = here();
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
              fixed: true,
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
      location: here(),
      subject,
      frame: { position: { x: -0.2, y: 1, z: 0.2 }, rotation: IDENTITY },
    }),
    held: { subject: "a", side: "right" as const, site: "handle" },
  };
}

function composed(stage: IPropCueStage): IMotionFeatureCase["composition"] {
  const fall = stage.fall ?? DEFAULT_FALL;
  return AutoMovieMotionHumanScene.propCueResponse(
    AutoMovieMotionHumanChain.subject("a"),
    AutoMovieMotionHumanChain.subject("b"),
    {
      location: here(),
      anchor: "show",
      display: {
        prop: "cup",
        hand: "right",
        pose: { position: DISPLAY, rotation: IDENTITY },
        approach: 1,
        hold: 1,
        recover: 1,
      },
      response: { type: "fall", ...fall, hold: 0.5 },
    },
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Where the cue shows the cup, from the displayer, who stands at the origin and faces +Z. */
const DISPLAY: IAutoMovieVector3 = { x: -0.2, y: 1.3, z: 0.4 };

function defaultCup(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypePourVessel.create(
    { location: here(), kind: "cup", id: "cup" },
    1,
  );
}

const DEFAULT_MOTORCYCLE: NonNullable<IPropCueStage["motorcycle"]> = {
  seatWidth: 0.3,
  seatDepth: 0.35,
  gripDiameter: 0.022225,
  forkRise: 0.2,
  forkBack: 0.3,
  pegRadius: 0.012,
  footrestHeight: 0.34,
  seed: 1,
};

const DEFAULT_MOUNT: NonNullable<IPropCueStage["mount"]> = {
  descent: 0.4,
  forward: 0.3,
  settle: 0.4,
  hold: 0.4,
};

const DEFAULT_FALL: NonNullable<IPropCueStage["fall"]> = {
  seated: 0.45,
  roll: 0.4,
};
