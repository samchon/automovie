import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Shot = Omit<AutoMovieMotionHumanCourt.IJumpShot, "at" | "prop" | "aim"> & {
  flightDuration: number;
};

interface ICourtStage {
  jumpShot?: Shot;
  layup?: Shot & Pick<AutoMovieMotionHumanCourt.ILayup, "feet">;
  rebound?: Omit<AutoMovieMotionHumanCourt.IRebound, "at">;
  contest?: Omit<AutoMovieMotionHumanCourt.IContest, "at">;
  boxOut?: Omit<AutoMovieMotionHumanCourt.IBoxOut, "hold">;
  ready?: Omit<AutoMovieMotionHumanCourt.IReady, "hold" | "relax">;
  guard?: Omit<AutoMovieMotionHumanCourt.IGuard, "opponent" | "protect" | "gap" | "recover">;
  steps?: Parameters<typeof AutoMovieMotionHumanGait.walk>[0]["steps"];
}

/**
 * A shooter holding the ball shoots it at the rim, off two feet in a jump shot
 * and in a layup: the events come in order, both feet are off the floor at the
 * release, and the hand has let the ball go by the follow-through.
 */
export function courtFeatures(stage: ICourtStage = {}): readonly IMotionFeatureCase[] {
  return [
    dribble(),
    shot("court-jump-shot", "jumpShot", stage.jumpShot, AutoMovieMotionHumanCourt.jumpShot),
    shot("court-layup", "layup", stage.layup, AutoMovieMotionHumanCourt.layup),
    {
      name: "court-rebound",
      location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 41, column: 7 },
      performers: [PERFORMER],
      get composition() {
        if (!stage.rebound)
          throw new MissingMotionFeatureInput("Missing rebound jump, timing and arm goals.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "rebound",
          location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 48, column: 11 },
          ...AutoMovieMotionHumanCourt.rebound({ ...stage.rebound, at: BOARD }),
        });
      },
      promises: [
        {
          type: "order",
          instants: ["gather", "takeoff", "grab", { type: "film", bound: "end" }],
        },
        {
          type: "height",
          bones: ["leftFoot", "rightFoot"],
          during: { type: "at", instants: ["grab"] },
          minimum: 0,
        },
        // Both hands grab high overhead, then bring the ball under the chin.
        ...(["palmLeft", "palmRight"] as const).map(
          (socket): IMotionFeaturePromise => ({
            type: "travel",
            point: { type: "socket", socket },
            from: "grab",
            to: { type: "film", bound: "end" },
            measure: "height",
            maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          }),
        ),
      ],
    },
    {
      name: "court-high-hand-contest",
      location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 78, column: 7 },
      performers: [PERFORMER],
      get composition() {
        if (!stage.contest)
          throw new MissingMotionFeatureInput("Missing contest timing, posture and arm marks.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "contest",
          location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 85, column: 11 },
          ...AutoMovieMotionHumanCourt.highHandContest({ ...stage.contest, at: BOARD }),
        });
      },
      promises: [
        { type: "order", instants: ["ready", "stroke", "strokeEnd", "relax"] },
        // The palms rise to `stroke` and come back to their entry placement.
        ...(["palmLeft", "palmRight"] as const).flatMap(
          (socket): IMotionFeaturePromise[] => [
            {
              type: "travel",
              point: { type: "socket", socket },
              from: { type: "film", bound: "start" },
              to: "stroke",
              measure: "height",
              minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            },
            {
              type: "travel",
              point: { type: "socket", socket },
              from: { type: "film", bound: "start" },
              to: { type: "film", bound: "end" },
              maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            },
          ],
        ),
      ],
    },
    {
      name: "court-box-out",
      location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 115, column: 7 },
      performers: [PERFORMER],
      get composition() {
        if (!stage.boxOut)
          throw new MissingMotionFeatureInput("Missing seal posture, hands, set and rise.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "boxOut",
          location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 122, column: 11 },
          ...AutoMovieMotionHumanCourt.boxOut({ ...stage.boxOut, hold: 0.5 }),
        });
      },
      promises: [
        { type: "order", instants: ["ready", "relax"] },
        sinks("ready"),
        // With its authored rise the seal stands back up after `relax`.
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: "relax",
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...planted("ready", "relax"),
      ],
    },
    {
      name: "court-ready",
      location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 143, column: 7 },
      performers: [PERFORMER],
      get composition() {
        if (!stage.ready)
          throw new MissingMotionFeatureInput("Missing ready posture, hands and set duration.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "ready",
          location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 150, column: 11 },
          ...AutoMovieMotionHumanCourt.ready({ ...stage.ready, relax: 0, hold: 0.6 }),
        });
      },
      promises: [
        { type: "order", instants: ["ready", "relax"] },
        // Without `relax` seconds the stance stays crouched to the end.
        sinks({ type: "film", bound: "end" }),
        ...planted("ready", { type: "film", bound: "end" }),
      ],
    },
    {
      name: "court-guard",
      location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 163, column: 7 },
      performers: [
        PERFORMER,
        { subject: "b", body: "m-average", at: ATTACKER, yaw: 180 },
      ],
      get composition() {
        if (!stage.guard || !stage.steps)
          throw new MissingMotionFeatureInput("Missing guard gait, phase split and attacker steps.");
        return AutoMovieMotionHumanChain.together([
          {
            chain: AutoMovieMotionHumanChain.subject("b"),
            playing: {
              id: "drive",
              location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 176, column: 15 },
              ...AutoMovieMotionHumanGait.walk({ to: DRIVE, steps: stage.steps }),
            },
          },
          {
            chain: AutoMovieMotionHumanChain.subject("a"),
            playing: {
              id: "guard",
              location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 184, column: 15 },
              ...AutoMovieMotionHumanCourt.guard({
                ...stage.guard, opponent: "b", gap: GAP,
                protect: { type: "world", transform: { position: BASKET, rotation: AutoMovieGeometryQuaternion.identity() } },
                recover: 3 - (stage.guard.guarding + stage.guard.contest),
              }),
            },
          },
        ] as const);
      },
      promises: [
        // Settled, the defender stands the requested gap from the attacker.
        {
          type: "apart",
          a: { type: "joint", subject: "a", bone: "hips" },
          b: { type: "joint", subject: "b", bone: "hips" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          on: "floor",
          minimum: GAP - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: GAP + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
  ];
}

/** The hips sit lower at an instant than where they entered. */
function sinks(to: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return {
    type: "travel",
    point: { type: "joint", bone: "hips" },
    from: { type: "film", bound: "start" },
    to,
    measure: "height",
    maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  };
}

/** Both soles stay where they stand between two instants. */
function planted(
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", socket },
      from,
      to,
      measure: "floor",
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
    }),
  );
}

/**
 * Two bounces of the ball held in the right hand: each push rides the ball
 * down by the stroke before letting it go, the floor returns it to the palm
 * for the next push, and the hand holds the last rebound.
 */
function dribble(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "dribble",
  });
  const held = (event: string): IMotionFeaturePromise => ({
    type: "contact",
    part: "rightHand",
    with: THROW_CASE_BALL.id,
    open: true,
    during: { type: "at", instants: [at(event)] },
  });
  const ball = { type: "site", prop: THROW_CASE_BALL.id, site: "grip" } as const;
  return {
    name: "court-dribble",
    location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 261, column: 5 },
    performers: [PERFORMER],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "dribble",
      location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 267, column: 7 },
      ...AutoMovieMotionHumanCourt.dribble({
        ball: THROW_CASE_BALL.id,
        hand: "right",
        count: 2,
        period: 0.8,
        contact: 0.3,
        palm: { x: -0.22, y: 0.2, z: 0.22 },
        stroke: STROKE,
      }),
    }),
    promises: [
      {
        type: "order",
        instants: [at("push1"), at("release1"), at("push2"), at("release2"), at("held")],
      },
      held("push1"),
      held("push2"),
      held("held"),
      {
        type: "travel",
        point: ball,
        from: at("push1"),
        to: at("release1"),
        measure: "height",
        minimum: -STROKE - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        maximum: -STROKE + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      ...planted({ type: "film", bound: "start" }, { type: "film", bound: "end" }),
    ],
  };
}

/** The dribble's push, metres the hand rides the ball down. */
const STROKE: number = 0.2;

/** One shot at the rim from quiet standing with the ball in the right hand. */
function shot<T extends Shot>(
  name: string,
  action: string,
  input: T | undefined,
  template: (params: T & AutoMovieMotionHumanCourt.IJumpShot) => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action,
  });
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 318, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    get composition() {
      if (!input)
        throw new MissingMotionFeatureInput("Missing shot flight, jump timing and arm goals.");
      return AutoMovieMotionHumanChain.subject("a").play({
        id: action,
        location: { file: "packages/motions/src/executable/cases/feature/courtFeatures.ts", line: 327, column: 9 },
        ...template({
          ...input, prop: THROW_CASE_BALL.id, at: RIM,
          aim: {
            type: "target", duration: input.flightDuration,
            target: { type: "world", transform: { position: RIM, rotation: AutoMovieGeometryQuaternion.identity() } },
            tolerance: 0,
          },
        }),
      });
    },
    promises: [
      {
        type: "order",
        instants: [at("gather"), at("takeoff"), at("release"), at("follow")],
      },
      {
        type: "height",
        bones: ["leftFoot", "rightFoot"],
        during: { type: "at", instants: [at("release")] },
        minimum: 0,
      },
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: THROW_CASE_BALL.id,
        open: false,
        during: { type: "at", instants: [at("follow")] },
      },
    ],
  };
}

/** The rim's centre, world metres: 3.05 m high (FIBA Official Basketball Rules), 4 m ahead. */
const RIM: IAutoMovieVector3 = { x: 0, y: 3.05, z: 4 };

/** A rebound off the board, above and just ahead of the player. */
const BOARD: IAutoMovieVector3 = { x: 0, y: 2.7, z: 0.8 };

/** The one player, or the defender. */
const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The basket the defender protects, behind it. */
const BASKET: IAutoMovieVector3 = { x: 0, y: 0, z: -3 };

/** Where the attacker starts, facing the defender, and where it drives. */
const ATTACKER: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
const DRIVE: IAutoMovieVector3 = { x: 1, y: 0, z: 1.8 };

/** The requested separation from the attacker, metres. */
const GAP: number = 1;
