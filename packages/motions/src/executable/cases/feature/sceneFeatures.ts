import { AutoMovieArchetypePlyoBox, AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanPace as Pace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGestureTemplates } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTemplates";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import { actPromises as See } from "../internal/actPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface ISceneStage {
  cup?: IAutoMovieModelDeclaration;
  lift?: number;
  look?: Pick<AutoMovieMotionHumanEveryday.ILook, "rise" | "hold" | "fall">;
}

/**
 * A listener answers a speaker with the response the scene asked for. A look back
 * reaches its target from planted feet, on the way of a walk or before a turn. A
 * prop is carried from where it stands to a mark or into a receptacle.
 */
export function sceneFeatures(stage: ISceneStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "scene-respond-look",
      location: here(),
      performers: [LISTENER, SPEAKER],
      get composition() {
        const gaze = stage.look ?? DEFAULT_LOOK;
        return addressed({ response: "look", gaze });
      },
      promises: [
        ...facing(
          { type: "region", subject: "b", region: "noseBridge" },
          answered("look"),
        ),
        ...planted(answered("look")),
      ],
    },
    {
      name: "scene-respond-still",
      location: here(),
      performers: [LISTENER, SPEAKER],
      composition: addressed({ response: "still", hold: 1 }),
      promises: [
        {
          type: "travel",
          point: { type: "joint", bone: "head" },
          from: { type: "film", bound: "start" },
          to: answered("stand"),
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...planted(answered("stand")),
      ],
    },
    {
      name: "scene-respond-acknowledge",
      location: here(),
      performers: [LISTENER, SPEAKER],
      get composition() {
        return addressed({
          response: "acknowledge", gaze: stage.look ?? DEFAULT_LOOK, nod: { ...NOD, kind: "nod" },
        });
      },
      promises: [
        ...facing({ type: "region", subject: "b", region: "noseBridge" }, answered("look")),
        // The nods come after the look has settled, each as deep as it is stated.
        { type: "order", instants: [answered("look"), on("nod", "strokeStart"), on("nod", "strokeEnd")] },
        ...Array.from({ length: NOD.count }, (_, i): IMotionFeaturePromise => ({
          type: "bend", subject: "a", bone: "head", axis: "flexion", since: on("nod", "strokeStart"),
          during: { type: "at", instants: [{
            type: "share", from: on("nod", "strokeStart"), to: on("nod", "strokeEnd"), share: (i + 0.5) / NOD.count,
          }] },
          minimum: NOD.swing.head - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
        })),
        ...planted(on("nod", "strokeEnd")),
      ],
    },
    {
      // The cup is set down 0.2 m to the side and the hand lets it go.
      name: "scene-clear-away",
      location: here(),
      performers: [LISTENER],
      get props() {
        return [
          AutoMovieMotionHumanObject.prop({
            id: "cup",
            location: here(),
            subject: stage.cup ?? defaultCup(),
            frame: { position: TAKEN, rotation: IDENTITY },
          }),
        ];
      },
      get composition() {
        return clearedAway({
          lift: stage.lift ?? 0.08,
          deposit: { type: "mark", to: { ...TAKEN, x: TAKEN.x - 0.2 } },
        });
      },
      promises: [
        {
          type: "travel",
          point: { type: "site", prop: "cup", site: "handle" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          minimum: 0.2 - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: 0.2 + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        LET_GO,
      ],
    },
    {
      // The cup goes along on a walk and stands on top of a plinth afterwards.
      name: "scene-clear-away-receptacle",
      location: here(),
      performers: [LISTENER],
      get props() {
        return [
          AutoMovieMotionHumanObject.prop({
            id: "cup", location: here(), subject: stage.cup ?? defaultCup(),
            frame: { position: TAKEN, rotation: IDENTITY },
          }),
          AutoMovieMotionHumanObject.prop({
            id: "plinth", location: here(), fixed: true, frame: { position: PLINTH, rotation: IDENTITY },
            subject: AutoMovieArchetypePlyoBox.create({
              location: here(), id: "plinth", kind: "wood", height: 0.85, width: 0.3, depth: 0.3, mass: 15,
            }),
          }),
        ];
      },
      get composition() {
        return clearedAway({
          lift: stage.lift ?? 0.08, walk: { to: STOP },
          deposit: { type: "receptacle", onto: { prop: "plinth", point: "surface" } },
        });
      },
      promises: [
        {
          type: "contact", part: "rightHand", kind: "grip", with: "cup", open: true,
          during: { type: "between", from: on("walk", "start"), to: on("walk", "end") },
        },
        {
          type: "meet", on: "floor", a: { type: "root", subject: "a" }, b: { type: "world", point: STOP },
          during: { type: "at", instants: [on("walk", "end")] },
        },
        {
          type: "meet", a: { type: "root", subject: "cup" }, b: { type: "site", prop: "plinth", site: "surface" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        LET_GO,
      ],
    },
    {
      name: "scene-look-back-planted",
      location: here(),
      performers: [LISTENER],
      cues: { noise: [{ name: "call", time: 0.75 }] },
      get composition() {
        const timing = stage.look ?? DEFAULT_LOOK;
        return AutoMovieMotionHumanScene.lookBack(
          standing("a", "wait", 0.5),
          {
            location: here(),
            type: "planted",
            gaze: {
              ...timing,
              target: { type: "world", transform: { position: BEHIND, rotation: IDENTITY } },
              cue: "signal",
            },
          },
          { type: "cue", track: "noise", event: "call", index: 0 },
        );
      },
      promises: [
        ...facing({ type: "world", point: BEHIND }, answered("look")),
        ...planted(answered("look")),
      ],
    },
    // The look costs the walker neither the way nor its end.
    ...(["walk", "run"] as const).map((kind): IMotionFeatureCase => ({
      name: `scene-look-back-${kind}`,
      location: here(),
      performers: [LISTENER],
      get composition() {
        return AutoMovieMotionHumanScene.lookBack(AutoMovieMotionHumanChain.subject("a"), {
          location: here(), type: "travel",
          travel: kind === "walk" ? { kind, params: { to: AWAY } } : { kind, params: { to: AWAY, pace: Pace.JOG } },
          gaze: { ...stage.look ?? DEFAULT_LOOK, target: worldAt(BESIDE), cue: "signal" },
        });
      },
      promises: [
        ...facing({ type: "world", point: BESIDE }, answered("look")),
        {
          type: "travel", point: { type: "joint", subject: "a", bone: "hips" }, along: { x: 0, y: 0, z: 1 },
          from: on("look", "start"), to: on("look", "end"), minimum: 0.5,
        },
        {
          type: "meet", on: "floor", a: { type: "root", subject: "a" }, b: { type: "world", point: AWAY },
          during: { type: "at", instants: [on("travel", "end")] },
        },
      ],
    })),
    {
      // The eyes go first, the feet turn after them and the eyes end on the same place.
      name: "scene-look-back-turn",
      location: here(),
      performers: [LISTENER],
      get composition() {
        const timing = stage.look ?? DEFAULT_LOOK;
        return AutoMovieMotionHumanScene.lookBack(standing("a", "wait", 0.5), {
          location: here(), type: "turn",
          gaze: { ...timing, target: worldAt(BEHIND), cue: "signal" },
          turn: { facing: { type: "yaw", yaw: 180 }, seconds: 3 },
          after: { ...timing, target: worldAt(BEHIND) },
        });
      },
      promises: [
        ...facing({ type: "world", point: BEHIND }, answered("look")),
        ...planted(answered("look")),
        ...facing({ type: "world", point: BEHIND }, answered("after")),
        // Turned round, the left shoulder is where the right one was.
        {
          type: "past", as: "share", point: See.joint("a", "leftUpperArm"), of: See.joint("a", "rightUpperArm"),
          along: { x: -1, y: 0, z: 0 }, during: { type: "at", instants: [on("turn", "arrive")] },
          minimum: Math.cos(15 * Math.PI / 180),
        },
      ],
    },
  ];
}

/** The cup is taken by its handle, carried where a walk is stated, and left. */
function clearedAway(
  props: Pick<Parameters<typeof AutoMovieMotionHumanScene.clearAway>[1], "lift" | "walk" | "deposit">,
): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanScene.clearAway(AutoMovieMotionHumanChain.subject("a"), {
    location: here(), prop: "cup", handle: "handle", hand: "right", ...props,
    pickUp: { reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35 },
    putDown: { carry: 0.45, releaseSeconds: 0.12, release: 0.35, setback: 0.08, retreat: 0.08 },
  });
}

function defaultCup(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypePourVessel.create(
    { location: here(), kind: "cup", id: "cup" },
    1,
  );
}

const DEFAULT_LOOK: NonNullable<ISceneStage["look"]> = {
  rise: 0.35,
  hold: 0.6,
  fall: 0.35,
};

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Where the cup stands before the body, world metres. */
const TAKEN: IAutoMovieVector3 = { x: -0.1, y: 0.9, z: 0.35 };

/** Where a walk with the cup ends, and the foot of the plinth before it. */
const STOP: IAutoMovieVector3 = { x: 0, y: 0, z: 1.8 };
const PLINTH: IAutoMovieVector3 = { x: -0.1, y: 0, z: STOP.z + 0.4 };

/** The end of a way straight ahead, and a place at eye height that the way leaves behind on the right. */
const AWAY: IAutoMovieVector3 = { x: 0, y: 0, z: 6 };
const BESIDE: IAutoMovieVector3 = { x: -2.5, y: 1.6, z: 0.2 };

const NOD = AutoMovieMotionHumanGestureTemplates.NODS.affirmative;

const LET_GO: IMotionFeaturePromise = {
  type: "contact", part: "rightHand", kind: "grip", with: "cup", open: false,
  during: { type: "at", instants: [{ type: "film", bound: "end" }] },
};

function worldAt(position: IAutoMovieVector3) {
  return { type: "world", transform: { position, rotation: IDENTITY } } as const;
}

/** The speaker talks and the listener answers it. */
function addressed(
  address:
    | { response: "still"; hold: number }
    | { response: "look"; gaze: Omit<AutoMovieMotionHumanEveryday.ILook, "target"> }
    | {
        response: "acknowledge";
        gaze: Omit<AutoMovieMotionHumanEveryday.ILook, "target">;
        nod: Parameters<typeof AutoMovieMotionHumanEveryday.gesture>[0];
      },
): IMotionFeatureCase["composition"] {
  return [
    standing("b", "line", 3),
    AutoMovieMotionHumanScene.respond(standing("a", "wait", 0.5), {
      location: here(),
      speaker: "b",
      cue: { type: "instant", performer: "b", anchor: "line", calls: [], iterations: [], name: "start", offset: 0.5 },
      ...address,
    }),
  ];
}

/** A person standing quietly for a while. */
function standing(
  subject: string,
  name: string,
  hold: number,
): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: name,
    location: here(),
    ...AutoMovieMotionHumanEveryday.stand({ hold }),
  });
}

/** When the listener's answering action has settled. */
function answered(action: string): IMotionFeatureCase.IEvent {
  return on(action, "settled");
}

/** An instant of one of the listener's actions. */
function on(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event };
}

/** The listener's eyes face a point at an instant. */
function facing(
  at: IMotionFeaturePoint,
  instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map(
    (bone): IMotionFeaturePromise => ({
      type: "aim",
      bone,
      at,
      during: { type: "at", instants: [instant] },
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
    }),
  );
}

/** The listener's feet stay planted at an instant. */
function planted(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise[] {
  return (["leftFoot", "rightFoot"] as const).map(
    (part): IMotionFeaturePromise => ({
      type: "contact",
      part,
      kind: "plant",
      open: true,
      during: { type: "at", instants: [instant] },
    }),
  );
}

/** The listener. */
const LISTENER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The speaker, ahead and to the listener's left, facing back. */
const SPEAKER: IMotionFeatureCase.IPerformer = {
  subject: "b",
  body: "m-average",
  at: { x: 0.8, y: 0, z: 1.5 },
  yaw: 180,
};

/** A point behind the listener's right shoulder at eye height. */
const BEHIND: IAutoMovieVector3 = { x: -1.5, y: 1.6, z: -1 };
