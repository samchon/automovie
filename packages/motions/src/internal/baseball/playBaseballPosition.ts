import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanIntercept } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { CROUCH_DESCENT } from "../everyday/CROUCH_DESCENT";
import { CROUCH_INCLINE } from "../everyday/CROUCH_INCLINE";
import { CROUCH_KNEE } from "../everyday/CROUCH_KNEE";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { ENTERED_ROOT } from "../reference-frames/ENTERED_ROOT";
import { IDENTITY } from "../reference-frames/IDENTITY";

type Instant = "start" | "set" | "ready" | "relax" | "end";

/** Sink into the fielding squat, present the hands, hold and stand again. */
export function playBaseballPosition(
  context: IAutoMovieMotionHumanActionContext<
    | IAutoMovieMotionHumanBaseball.ICatcherCrouch
    | IAutoMovieMotionHumanBaseball.IGroundBall
  >,
): ReturnType<typeof performLayered> {
  const p: typeof context.params = context.params;
  const depth: "full" | "partial" =
    p.kind === "catcherCrouch" ? "full" : "partial";
  const descent: IAutoMovieMotionHumanPhases.Length = {
    type: "scaled",
    duration: CROUCH_DESCENT[depth],
    by: "hipHeight",
    reference: 0.53 * 1.753,
  };
  const rises: boolean = p.relax !== 0;
  const grounder: IAutoMovieMotionHumanBaseball.IGrounder | undefined =
    p.kind === "groundBall" ? p.grounder : undefined;
  return performLayered<Instant>(context, {
    family: "baseball",
    decisive: "ready",
    interrupts: defineHumanCuts({
      rows: [
        { target: "any", window: { start: "ready", end: 1 }, blend: "smooth" },
      ],
    }),
    timing: {
      phases: [
        { name: "set", length: descent },
        { name: "ready", length: p.hold, still: true },
        ...(rises
          ? [{ name: "relax", length: p.relax ?? descent } as const]
          : []),
      ],
      ...(rises ? {} : { names: { end: "relax" } }),
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    body: [
      AutoMovieMotionHumanBase.stand<Instant>(),
      AutoMovieMotionHumanTrunk.crouch<Instant>({
        start: "start",
        end: "end",
        rise: { start: "start", end: "ready" },
        fall: rises ? { start: "relax", end: "end" } : 0,
        depth: {
          type: "knee",
          degrees: CROUCH_KNEE[depth],
          heels: depth === "full" ? "up" : "flat",
        },
        pitch: CROUCH_INCLINE[depth],
      }),
    ],
    limbs: [
      actBySide<Instant>({ type: "dominant", limb: "hand", other: true }, (gloved) =>
        grounder === undefined
          ? hold(
              gloved,
              rises,
              p.kind === "catcherCrouch"
                ? presented(gloved, p.glove)
                : toFloor(gloved),
            )
          : receive(gloved, grounder)),
      // The hand that fields the ball works alone.
      ...(grounder === undefined
        ? [
            actBySide<Instant>({ type: "dominant", limb: "hand" }, (throwing) =>
              hold(
                throwing,
                rises,
                p.kind === "catcherCrouch"
                  ? {
                      effector: { type: "hand", side: throwing, surface: "grip" },
                      target: { type: "place", name: "hang", side: throwing },
                      align: "frame",
                    }
                  : overGlove(throwing),
              )),
          ]
        : []),
    ],
  });
}

/** Hold a hand where the position puts it. */
function hold(
  side: AutoMovieHumanSide,
  rises: boolean,
  goal: IAutoMovieMotionHumanEffectorGoal,
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    stages: [
      {
        type: "goal",
        goal,
        start: "ready",
        ...(rises ? { end: "relax" as const } : {}),
      },
    ],
    ...(rises ? { back: "end" as const, upright: "end" as const } : {}),
  });
}

/**
 * Show the glove's palm to the pitch, fingers up, where it was set from the
 * standing pelvis as the action began.
 */
function presented(
  side: AutoMovieHumanSide,
  glove: IAutoMovieVector3,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: ENTERED_ROOT,
      x: { metres: glove.x },
      y: { shares: { hipHeight: 1 }, metres: glove.y },
      z: { metres: glove.z },
      facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
    },
    align: "frame",
  };
}

/** Lay the longest finger's tip on the floor ahead of the feet. */
function toFloor(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "middleTip" },
    target: { type: "place", name: "floor" },
    align: "contact",
  };
}

/** Face the glove's palm from a ball's width above it. */
function overGlove(
  throwing: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side: throwing, surface: "palm" },
    target: {
      type: "offset",
      of: { type: "site", site: throwing === "left" ? "palmRight" : "palmLeft" },
      // The gap stays upright as the glove tips toward the floor.
      axes: "world",
      transform: { position: { x: 0, y: BALL, z: 0 }, rotation: IDENTITY },
    },
    align: "contact",
    track: "live",
  };
}

/** Field the rolling ball at `ready`, bare-handed or in the glove's pocket. */
function receive(
  side: AutoMovieHumanSide,
  { ball, partner, glove }: IAutoMovieMotionHumanBaseball.IGrounder,
): IAutoMovieMotionHumanOperand<Instant> {
  return glove === undefined
    ? AutoMovieMotionHumanIntercept.take<Instant>({
        prop: ball,
        against: partner,
        side,
        time: "ready",
      })
    : AutoMovieMotionHumanIntercept.takeGloved<Instant>({
        prop: ball,
        against: partner,
        side,
        target: { type: "worn", prop: glove, site: "pocket" },
        time: "ready",
      });
}

/**
 * A baseball's diameter, metres: the 9 to 9.25 inch circumference of the
 * Official Baseball Rules (rule 3.01) divided by pi, at its middle.
 */
const BALL: number = (9.125 * 0.0254) / Math.PI;
