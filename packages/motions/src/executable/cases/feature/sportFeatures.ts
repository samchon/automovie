import {
  AutoMovieArchetypeBench,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A standing instep kick leaves a lying football still until the foot reaches
 * it and sends it away afterwards; a keeper's dive to either side takes off,
 * lands and ends low and to that side.
 */
export function sportFeatures(): readonly IMotionFeatureCase[] {
  return [
    kick(),
    dive("left"),
    dive("right"),
    sprintStart(),
    mimed("dig"),
    mimed("set"),
    mimed("throwIn"),
    slidingTackle(),
    fielding("catcherCrouch"),
    fielding("groundBall"),
    stepVault(),
  ];
}

/**
 * A step vault bears on the left palm and the right foot on a low top, crosses
 * it and stands beyond.
 */
function stepVault(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "parkourVault",
  });
  return {
    name: "sport-step-vault",
    performers: [{ subject: "a", body: "m-average" }],
    props: [
      AutoMovieMotionHumanObject.prop(
        "bench",
        requireArchetypeFixture(AutoMovieArchetypeBench.create({})),
        // Its length across the path, just ahead.
        { at: { x: 0, y: 0, z: 0.6 }, yaw: 90, fixed: true },
      ),
    ],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "parkourVault",
      template: AutoMovieMotionHumanSport.parkourVault,
      params: { kind: "vault", over: { prop: "bench", point: "surface" } },
    }).node,
    promises: [
      {
        type: "order",
        instants: [
          at("palmBearing"),
          at("stepBearing"),
          at("throughLanded"),
          at("vaultStood"),
        ],
      },
      {
        type: "contact",
        part: "leftHand",
        open: true,
        during: { type: "at", instants: [at("stepBearing")] },
      },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: { type: "film", bound: "start" },
        to: at("vaultStood"),
        measure: "floor",
        minimum: 0.6,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A forward hip slide from a push off both feet lands low and travels. */
function slidingTackle(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "slidingTackle",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const hips: IMotionFeaturePoint = {
    type: "joint",
    subject: "a",
    bone: "hips",
  };
  return {
    name: "sport-sliding-tackle",
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "slidingTackle",
      template: AutoMovieMotionHumanSport.slidingTackle,
      params: {
        side: "right",
        lean: 0.2,
        feet: "both",
        push: 0.3,
        velocity: { x: 0, y: 1, z: 2.5 },
        friction: 0.6,
        settle: 1,
      },
    }).node,
    promises: [
      { type: "order", instants: [at("flight"), at("touchdown")] },
      {
        type: "travel",
        point: hips,
        from: start,
        to: at("touchdown"),
        measure: "height",
        maximum: -0.3,
      },
      {
        type: "travel",
        point: hips,
        from: at("touchdown"),
        to: { type: "film", bound: "end" },
        measure: "floor",
        minimum: AutoMovieCoreFilmTolerance.SITE,
      },
    ],
  };
}

/** A fielder sinks into the position, holds it and stands again. */
function fielding(kind: "catcherCrouch" | "groundBall"): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "baseball",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const hips: IMotionFeaturePoint = {
    type: "joint",
    subject: "a",
    bone: "hips",
  };
  return {
    name: `sport-baseball-${kind}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "baseball",
      template: AutoMovieMotionHumanSport.baseball,
      params:
        kind === "catcherCrouch"
          ? // The catcher's target in the public contract's own example.
            { kind, hold: 0.5, glove: { x: 0.1, y: -0.3, z: 0.55 } }
          : { kind, hold: 0.5 },
    }).node,
    promises: [
      {
        type: "order",
        instants: [at("set"), at("ready"), at("relax")],
      },
      {
        type: "travel",
        point: hips,
        from: start,
        to: at("ready"),
        measure: "height",
        maximum: -0.2,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A team skill that needs no ball runs its stroke and ends standing. */
function mimed(kind: "dig" | "set" | "throwIn"): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "ballSport",
  });
  return {
    name: `sport-ball-${kind}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "ballSport",
      template: AutoMovieMotionHumanSport.ballSport,
      params: { kind },
    }).node,
    promises: [
      {
        type: "order",
        instants: [
          at("ready"),
          at("strokeStart"),
          at("stroke"),
          at("strokeEnd"),
          at("relax"),
        ],
      },
      { type: "end", base: "standing" },
    ],
  };
}

/** A block start: on the marks, set, away at the gun. */
function sprintStart(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "athletics",
  });
  const hips: IMotionFeaturePoint = {
    type: "joint",
    subject: "a",
    bone: "hips",
  };
  const hand = (
    part: "leftHand" | "rightHand",
    instant: IMotionFeatureCase.IEvent | IMotionFeatureCase.IFilm,
    open: boolean,
  ): IMotionFeatureCase["promises"][number] => ({
    type: "contact",
    part,
    open,
    during: { type: "at", instants: [instant] },
  });
  return {
    name: "sport-sprint-start",
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "athletics",
      template: AutoMovieMotionHumanSport.athletics,
      params: { front: "left", hold: 1, drive: 0.35 },
    }).node,
    promises: [
      {
        type: "order",
        instants: [
          at("onYourMarks"),
          at("set"),
          at("gun"),
          at("release"),
          at("rearBlockOff"),
          at("blockExit"),
        ],
      },
      hand("leftHand", at("set"), true),
      hand("rightHand", at("set"), true),
      hand("leftHand", at("blockExit"), false),
      hand("rightHand", at("blockExit"), false),
      {
        type: "travel",
        point: hips,
        from: at("onYourMarks"),
        to: at("set"),
        measure: "height",
        minimum: AutoMovieCoreFilmTolerance.SITE,
      },
      {
        type: "travel",
        point: hips,
        from: at("gun"),
        to: at("blockExit"),
        measure: "floor",
        minimum: AutoMovieCoreFilmTolerance.SITE,
      },
    ],
  };
}

function kick(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "kickBall",
  });
  const ball = football();
  return {
    name: "sport-kick-ball",
    performers: [{ subject: "a", body: "m-average" }],
    props: [ball],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "kickBall",
      template: AutoMovieMotionHumanSport.kickBall,
      params: {
        ball: ball.subject,
        foot: "right",
        backswing: 0.2,
        followThrough: 0.2,
        recovery: 0.4,
        speed: 5,
      },
    }).node,
    promises: [
      {
        type: "order",
        instants: [
          at("ready"),
          at("strokeStart"),
          at("stroke"),
          at("strokeEnd"),
          at("relax"),
        ],
      },
      {
        type: "travel",
        point: { type: "site", prop: ball.subject, site: "grip" },
        from: { type: "film", bound: "start" },
        to: at("stroke"),
        measure: "distance",
        maximum: AutoMovieCoreFilmTolerance.SITE,
      },
      {
        type: "travel",
        point: { type: "site", prop: ball.subject, site: "grip" },
        from: at("stroke"),
        to: { type: "film", bound: "end" },
        measure: "floor",
        minimum: AutoMovieCoreFilmTolerance.SITE,
      },
    ],
  };
}

function dive(side: AutoMovieHumanSide): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "goalkeeperDive",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  return {
    name: `sport-keeper-dive-${side}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "goalkeeperDive",
      template: AutoMovieMotionHumanSport.goalkeeperDive,
      params: {
        side,
        feet: "both",
        push: 0.3,
        // The performer's left is world +X.
        velocity: { x: side === "left" ? 2 : -2, y: 1.5, z: 0 },
        friction: 0.6,
        settle: 1,
      },
    }).node,
    promises: [
      { type: "order", instants: [at("flight"), at("touchdown")] },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: start,
        to: at("touchdown"),
        measure: "height",
        maximum: -0.3,
      },
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: start,
        to: at("touchdown"),
        measure: "floor",
        minimum: 0.3,
      },
    ],
  };
}

/** A football lying just ahead of the right foot. */
function football(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "football",
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
    { at: { x: -0.1, y: 0, z: 0.3 }, yaw: 0 },
  );
}
