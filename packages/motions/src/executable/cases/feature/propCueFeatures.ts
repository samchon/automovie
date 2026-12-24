import {
  AutoMovieArchetypeMotorcycle,
  AutoMovieArchetypePourVessel,
  AutoMovieArchetypeWheelchair,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import { actPromises as See } from "../internal/actPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A held prop is brought to its display pose on the accent and returned, and
 * the second actor's response starts at that accent.
 */
export function propCueFeatures(): readonly IMotionFeatureCase[] {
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
      get props() { return [heldCup()]; },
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
    answered("fall", { type: "fall", seated: 0.45, roll: 0.4, hold: 0.5 }, [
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
    mountedDisplay("scene-mounted-prop-display"),
    // The accent waits for a beat of the ride instead of the shortest way there.
    mountedDisplay("scene-mounted-prop-display-cued", { type: "instant", performer: "a", anchor: "ride", calls: [], iterations: [], name: "start", offset: BEAT }),
    wheelchairDisplay(),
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

/** The cup before the face of the displayer, who stands at the origin and faces +Z, and the seconds of its way there, its stay and its way back. */
const CUP_DISPLAY = {
  prop: "cup", hand: "right", pose: { position: { x: -0.2, y: 1.3, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  approach: 1, hold: 1, recover: 1,
} as const;
const DISPLAY: IAutoMovieVector3 = CUP_DISPLAY.pose.position;

/** Somebody sits in a wheelchair as on any chair, one hand on its arm, and shows the prop in the other. */
function wheelchairDisplay(): IMotionFeatureCase {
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
        heldCup(),
      ];
    },
    get composition() {
      return AutoMovieMotionHumanScene.mountedPropDisplay(AutoMovieMotionHumanChain.subject("a"), {
        location,
        mount: { ...MOUNT, seat: AutoMovieMotionHumanObject.prepareSeat("chair", "seat") },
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
function mountedDisplay(name: string, cue?: AutoMovieMotionHumanScene.IDisplay["cue"]): IMotionFeatureCase {
  const seat = AutoMovieMotionHumanObject.prepareSeat("bike", "seat");
  const shown = AutoMovieMotionHumanScene.mountedPropDisplay(
    AutoMovieMotionHumanChain.subject("a"),
    {
      location: here(),
      mount: { ...MOUNT, seat },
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
      const location = here();
      const model = AutoMovieArchetypeMotorcycle.create({
        location, id: "bike", kind: "motorcycle", seatWidth: 0.3, seatDepth: 0.35, gripDiameter: 0.022225,
        forkRise: 0.2, forkBack: 0.3, pegRadius: 0.012, footrestHeight: 0.34,
      }, 1);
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
            heldCup(),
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
function heldCup() {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "cup",
      location: here(),
      subject: AutoMovieArchetypePourVessel.create({ location: here(), kind: "cup", id: "cup" }, 1),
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

/** The seconds of each phase of sitting down on a chair or a motorcycle. */
const MOUNT = { descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.4 };
