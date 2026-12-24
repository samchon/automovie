import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IGazeStage {
  look?: Pick<AutoMovieMotionHumanEveryday.ILook, "rise" | "hold" | "fall">;
}

/**
 * A look turns the eyes to the target first and the parts that follow settle
 * after them, so the eyes face the target when the look has settled, however
 * far it stands, and a part joins only where the target needs it: a target the
 * eyes reach alone leaves the head, a target past the head's share brings the
 * trunk, and the arms that hang free are let out with a turning trunk and stay
 * with a trunk that keeps still. A cued look starts later than one at once. The
 * quiet eye of an aimed movement is on its target before the movement opens and
 * stays there past its decisive instant.
 */
export function gazeFeatures(stage: IGazeStage = {}): readonly IMotionFeatureCase[] {
  const timing = stage.look ?? LOOK;
  return [
    {
      // A look with no cue goes only to a place the performer knows, within the
      // field of its sight: a target behind the shoulder is refused as unseen.
      name: "gaze-look-refuses-unseen-target",
      location: here(),
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "look",
        location: here(),
        ...AutoMovieMotionHumanEveryday.look({ target: world(at(120)), recruit: "trunk", ...timing }),
      }),
      promises: [{ type: "refuse", axis: "operands[0].props.target" }],
    },
    ...(
      [
        // Who knows what stands behind them turns to it without a cue.
        ["known-place", AutoMovieMotionHumanEveryday.look({ target: world(at(120)), recruit: "trunk", field: 180, ...timing })],
        ["over-shoulder", AutoMovieMotionHumanEveryday.overShoulderGlance({ target: world(at(120)), ...timing })],
      ] as const
    ).map(
      ([name, play]): IMotionFeatureCase => ({
        name: `gaze-look-${name}`,
        location: here(),
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({ id: "look", location: here(), ...play }),
        promises: [
          { type: "order", instants: ["gazeOn", "settled", END] },
          ...facing(at(120), { type: "at", instants: ["settled"] }),
          {
            // The trunk turns to the left with it, so the right shoulder comes ahead of the left one.
            type: "past", as: "share", point: { type: "region", region: "shoulderRight" }, of: { type: "region", region: "shoulderLeft" },
            along: { x: 0, y: 0, z: 1 }, during: { type: "at", instants: ["settled"] }, minimum: 0.17,
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(
      [
        ["eyes", 20, undefined],
        ["head", 80, "seen"],
      ] as const
    ).map(
      ([recruit, degrees, cue]): IMotionFeatureCase => ({
        name: `gaze-look-${recruit}-${degrees}`,
        location: here(),
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "look",
          location: here(),
          ...AutoMovieMotionHumanEveryday.look({
            target: world(at(degrees)),
            recruit,
            ...timing,
            ...(cue === undefined ? {} : { cue }),
          }),
        }),
        promises: [
          { type: "order", instants: ["gazeOn", "settled"] },
          // A recruited part turns after the eyes have arrived.
          ...(recruit === "eyes"
            ? []
            : [
                {
                  type: "last",
                  from: "gazeOn",
                  to: "settled",
                  minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
                } satisfies IMotionFeaturePromise,
              ]),
          ...facing(at(degrees), { type: "at", instants: ["settled"] }),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(["seen", "signal"] as const).map(
      (cue): IMotionFeatureCase => ({
        name: `gaze-look-cued-${cue}`,
        location: here(),
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "look",
          location: here(),
          ...AutoMovieMotionHumanEveryday.look({ target: world(at(120)), recruit: "trunk", cue, ...timing }),
        }),
        promises: [
          { type: "order", instants: [START, "gazeOn", "settled", END] },
          // The cue's reaction time passes before the eyes move.
          {
            type: "last",
            from: START,
            to: "gazeOn",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          },
          ...facing(at(120), { type: "at", instants: ["settled"] }),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(["novice", "elite"] as const).map(
      (level): IMotionFeatureCase => ({
        name: `gaze-quiet-eye-${level}`,
        location: here(),
        performers: [{ ...PERFORMER, proficiency: { type: "level", level } }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "aimed",
          location: here(),
          ...act({
            target: world(at(30)),
            recruit: "eyes",
            quiet: { opens: "approach", decisive: "contact" },
          }),
        }),
        promises: [
          // The eyes are on the target before the aimed movement opens and
          // stay on it past the decisive instant; nothing moves before the act.
          {
            type: "order",
            instants: [START, "gazeOn", "approach", "contact", END],
          },
          {
            type: "last",
            from: "gazeOn",
            to: "approach",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          },
          ...facing(at(30), {
            type: "between",
            from: "approach",
            to: "contact",
          }),
        ],
      }),
    ),
    {
      // The same act by two performers: the elite's eyes are on the target
      // earlier than the novice's, by the longer quiet-eye lead.
      name: "gaze-quiet-eye-skill",
      location: here(),
      performers: [
        {
          subject: "novice",
          body: "m-average",
          at: { x: -0.9, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "novice" },
        },
        {
          subject: "elite",
          body: "m-average",
          at: { x: 0.9, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "elite" },
        },
      ],
      composition: (["novice", "elite"] as const).map(
        (subject) =>
          AutoMovieMotionHumanChain.subject(subject).play({
            id: "aimed",
            location: here(),
            ...act({
              target: world(at(30)),
              recruit: "eyes",
              quiet: { opens: "approach", decisive: "contact" },
            }),
          }),
      ),
      promises: [
        {
          type: "last",
          from: { type: "event", subject: "elite", event: "gazeOn" },
          to: { type: "event", subject: "novice", event: "gazeOn" },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ],
    },
    ...(
      [
        ["trunk", 120],
        ["trunk", 30],
        ["head", 120],
      ] as const
    ).map(
      ([recruit, degrees]): IMotionFeatureCase => ({
        name: `gaze-hanging-arms-${recruit}-${degrees}`,
        location: here(),
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "turning",
          location: here(),
          ...act({
            target: world(at(degrees)),
            recruit,
            hanging: ["left", "right"],
          }),
        }),
        promises: [
          { type: "order", instants: ["gazeOn", "settled"] },
          // The arms are let out only when the look turns the trunk; they never
          // come nearer the body than in the quiet stance.
          ...(["leftUpperArm", "rightUpperArm"] as const).map(
            (bone): IMotionFeaturePromise =>
              recruit === "trunk" && degrees === 120
                ? {
                    // The turn is to the left: the right arm would cross the
                    // thigh and is let out; the left arm swings away from the
                    // body already and only never comes nearer than it stood.
                    type: "bend",
                    bone,
                    axis: "abduction",
                    since: START,
                    during: { type: "at", instants: ["settled"] },
                    minimum:
                      bone === "rightUpperArm"
                        ? AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE
                        : -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
                  }
                : {
                    type: "bend",
                    bone,
                    axis: "abduction",
                    since: START,
                    during: { type: "at", instants: ["settled"] },
                    minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
                    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
                  },
          ),
        ],
      }),
    ),
  ];
}

/** Both eyes face a point while the span lasts. */
function facing(
  point: IAutoMovieVector3,
  during: IMotionFeaturePromise.IAim["during"],
): IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map(
    (bone): IMotionFeaturePromise => ({
      type: "aim",
      bone,
      at: { type: "world", point },
      during,
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
    }),
  );
}

/**
 * An act of a wait, an approach, a decisive contact and a release, on which one
 * look is laid over the approach.
 */
function act(
  look: Pick<
    IAutoMovieMotionHumanLook.IAt<"approach" | "contact">,
    "target" | "quiet"
  > & {
    recruit: IAutoMovieMotionHumanGaze.Recruit;
    hanging?: readonly AutoMovieHumanSide[];
  },
): IAutoMovieMotionHumanPlay {
  return {
    name: "aimedLook",
    law: {
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "delay", length: 1.5, event: false },
            { name: "approach", length: 0.8 },
            { name: "contact", length: 0.3 },
            { name: "release", length: 0.4 },
          ],
          names: { contact: "settled" },
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "lookAt", name: "look", over: ["base"] }],
      policy: { decisive: "contact" },
    },
    binding: {
      operands: {
        look: AutoMovieMotionHumanLook.at<"approach" | "contact" | "end">({
          start: "approach",
          end: "end",
          arrival: "gazeOn",
          ...look,
        }),
      },
    },
  };
}

/** A fixed world frame at a point. */
function world(
  point: IAutoMovieVector3,
): IAutoMovieMotionHumanLook.IAt["target"] {
  return {
    type: "world",
    transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** A point at eye height 3 m away, `degrees` to the left of the facing. */
function at(degrees: number): IAutoMovieVector3 {
  const turned = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);
  return AutoMovieGeometryQuaternion.rotateVector(turned, { x: 0, y: 1.6, z: 3 });
}

/** Authored look rise, hold and fall seconds for the gaze feature cases. */
const LOOK: Pick<AutoMovieMotionHumanEveryday.ILook, "rise" | "hold" | "fall"> = {
  rise: 0.4,
  hold: 1.2,
  fall: 0.4,
};

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

const START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
