import {
  AutoMovieArchetypeMotorcycle,
  AutoMovieArchetypePourVessel,
  AutoMovieArchetypeWheelchair,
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
import { actPromises as See } from "../internal/actPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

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
  const fall = stage.fall ?? DEFAULT_FALL;
  /** The display on one track and an answer of the second actor that begins on its accent. */
  function answered(
    label: string, response: AutoMovieMotionHumanScene.IResponse["response"], promises: readonly IMotionFeaturePromise[],
  ): IMotionFeatureCase {
    return {
      name: `scene-prop-cue-${label}`,
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: WATCHER, yaw: 180 },
      ],
      get props() {
        return [heldCup(stage.cup ?? defaultCup())];
      },
      composition: composed(response),
      promises: [
        {
          type: "order",
          instants: ["accent", "restore"],
        },
        {
          // The prop starts well away from the pose it is shown in.
          type: "apart",
          a: { type: "root", subject: "cup" },
          b: { type: "world", point: DISPLAY },
          during: { type: "at", instants: [{ type: "film", bound: "start" }] },
          minimum: 0.2,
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
          // The answer starts on the accent itself, and nothing of it before.
          type: "last",
          from: "accent",
          to: { type: "event", subject: "b", event: "start" },
          minimum: 0,
          maximum: 0,
        },
        {
          type: "travel", point: { type: "joint", subject: "b", bone: "hips" }, from: { type: "film", bound: "start" },
          to: "accent", maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...promises,
      ],
    };
  }
  return [
    answered("fall", { type: "fall", ...fall, hold: 0.5 }, [
      {
        type: "height", subject: "b", bones: ["hips", "chest", "head"],
        during: { type: "at", instants: [{ type: "event", subject: "b", event: "end" }] },
        minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      { type: "end", subject: "b", base: "lying" },
    ]),
    answered("exit", { type: "exit", walk: { to: DOOR } }, [{
      type: "meet", on: "floor", a: { type: "root", subject: "b" }, b: { type: "world", point: DOOR },
      during: { type: "at", instants: [{ type: "event", subject: "b", event: "end" }] },
    }]),
    answered("react", {
      type: "react",
      reaction: {
        reaction: "startle", target: { kind: "prop", subject: "cup", point: "handle" }, latency: 0.15, operations: [],
        clock: { phases: [
          { name: "prepare", length: 0.2, fixed: true },
          { name: "strokeStart", length: 0.3, fixed: true },
          { name: "strokeEnd", length: 0.3, fixed: true },
        ] },
      },
    }, See.watches("b", { type: "site", prop: "cup", site: "handle" }, See.at(See.event("strokeEnd", "b")))),
    mountedDisplay(stage, "scene-mounted-prop-display"),
    // The accent waits for a beat of the ride instead of the shortest way there.
    mountedDisplay(stage, "scene-mounted-prop-display-cued", { type: "instant", performer: "a", anchor: "ride", calls: [], iterations: [], name: "start", offset: BEAT }),
    wheelchairDisplay(stage),
  ];
}

/** Seconds of the ride at which its cue comes, longer than the display's own way there. */
const BEAT = 2.5;

/** Where the second actor watches from, and where one who leaves goes. */
const WATCHER: IAutoMovieVector3 = { x: 1.2, y: 0, z: 1.5 };
const DOOR: IAutoMovieVector3 = { x: 3.2, y: 0, z: 0.5 };

/** The cup is shown from the accent to the return, held all the while, and the other hand is on the carrier. */
function displayed(carrier: string): readonly IMotionFeaturePromise[] {
  const shown: IMotionFeatureCase.IBetween = { type: "between", from: "accent", to: "restore" };
  return [
    { type: "order", instants: ["accent", "restore"] },
    { type: "meet", a: { type: "root", subject: "cup" }, b: { type: "world", point: DISPLAY }, during: shown },
    { type: "contact", part: "rightHand", kind: "grip", with: "cup", open: true, during: shown },
    { type: "contact", part: "leftHand", with: carrier, open: true, during: shown },
  ];
}

/** The cup before the face, and the seconds of its way there, its stay and its way back. */
const CUP_DISPLAY = {
  prop: "cup", hand: "right", pose: { position: { x: -0.2, y: 1.3, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  approach: 1, hold: 1, recover: 1,
} as const;
const DISPLAY: IAutoMovieVector3 = CUP_DISPLAY.pose.position;

/** Somebody sits in a wheelchair as on any chair, one hand on its arm, and shows the prop in the other. */
function wheelchairDisplay(stage: IPropCueStage): IMotionFeatureCase {
  const location = here();
  return {
    name: "scene-seated-prop-display",
    location,
    performers: [{ subject: "a", body: "m-average", at: { x: 0, y: 0, z: 0.56 } }],
    get props() {
      return [
        AutoMovieMotionHumanObject.prop({
          id: "chair", location, fixed: true, frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          subject: AutoMovieArchetypeWheelchair.create({
            location, id: "chair", kind: "selfPropelled", model: "ergo3-410-7",
            wheelLocks: true, swingAwayFootplates: true, removableArmrests: true,
          }, 1),
        }),
        heldCup(stage.cup ?? defaultCup()),
      ];
    },
    get composition() {
      return AutoMovieMotionHumanScene.mountedPropDisplay(AutoMovieMotionHumanChain.subject("a"), {
        location,
        mount: { ...stage.mount ?? DEFAULT_MOUNT, seat: AutoMovieMotionHumanObject.prepareSeat("chair", "seat") },
        ride: {
          on: "chair", duration: 5, seat: "seat", posture: "seat", hands: { left: "leftArm" },
          feet: { left: "leftFootplate", right: "rightFootplate" },
        },
        display: CUP_DISPLAY,
      });
    },
    promises: [
      ...displayed("chair"),
      { type: "contact", part: "seat", with: "chair", open: true, during: { type: "between", from: "accent", to: "restore" } },
      { type: "end", base: "seated" },
    ],
  };
}

/**
 * A rider with one hand on the motorcycle shows the prop in the other on the
 * accent and keeps hold of it.
 */
function mountedDisplay(
  stage: IPropCueStage, name: string, cue?: AutoMovieMotionHumanScene.IDisplay["cue"],
): IMotionFeatureCase {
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
        posture: "astride",
        hands: { left: "leftGrip" },
        feet: { left: "leftFootrest", right: "rightFootrest" },
      },
      display: CUP_DISPLAY,
      ...(cue === undefined ? {} : { cue }),
    },
  );
  return {
    name,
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
      ...displayed("bike"),
      ...(cue === undefined ? [] : [{
        type: "last", from: { type: "event", subject: "a", action: "ride", event: "start" }, to: "accent",
        minimum: BEAT - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        maximum: BEAT + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      } satisfies IMotionFeaturePromise]),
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

function composed(response: AutoMovieMotionHumanScene.IResponse["response"]): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanScene.propCueResponse(
    AutoMovieMotionHumanChain.subject("a"),
    AutoMovieMotionHumanChain.subject("b"),
    {
      location: here(),
      anchor: "show",
      display: CUP_DISPLAY,
      response,
    },
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Where the cue shows the cup, from the displayer, who stands at the origin and faces +Z. */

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
