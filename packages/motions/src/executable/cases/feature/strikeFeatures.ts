import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStrike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A bare-handed strike launches, lands its fist on the region it was aimed at
 * and returns to the guard; a person beyond the arm and the step of the stance
 * is refused with the axis that names the elbow.
 */
export function strikeFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "strike-punch-straight",
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "punch",
        template: AutoMovieMotionHumanStrike.punch,
        params: {
          technique: "straight",
          at: { kind: "person", subject: "b", region: "sternum" },
        },
      }).node,
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "launch", action: "punch" },
            { type: "event", subject: "a", event: "impact", action: "punch" },
            { type: "event", subject: "a", event: "recovered", action: "punch" },
          ],
        },
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "fistLeft" },
          b: { type: "region", subject: "b", region: "sternum" },
          during: {
            type: "at",
            instants: [{ type: "event", subject: "a", event: "impact", action: "punch" }],
          },
        },
      ],
    },
    {
      name: "strike-punch-beyond-reach",
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 5, y: 0, z: 0 }, yaw: 270 },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "punch",
        template: AutoMovieMotionHumanStrike.punch,
        params: {
          technique: "straight",
          at: { kind: "person", subject: "b", region: "sternum" },
        },
      }).node,
      promises: [{ type: "refuse", axis: "elbow" }],
    },
    // The punches land the knuckles, and the straight, the hook, the uppercut
    // and the hammerfist each land the elbow at its own bend (IBA coaching
    // manual pp. 42 to 45, as `IAutoMovieMotionHumanPunch` records).
    row({ name: "jab", template: AutoMovieMotionHumanStrike.jab, region: "chin", params: aimed, distance:PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 5, 25] }),
    row({ name: "cross", template: AutoMovieMotionHumanStrike.cross, region: "chin", params: aimed, distance:PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 5, 25] }),
    row({ name: "leadHook", template: AutoMovieMotionHumanStrike.leadHook, region: "chin", params: aimed, distance:PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 70, 100] }),
    row({ name: "rearHook", template: AutoMovieMotionHumanStrike.rearHook, region: "chin", params: aimed, distance:PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 70, 100] }),
    row({ name: "leadUppercut", template: AutoMovieMotionHumanStrike.leadUppercut, region: "chin", params: aimed, distance:PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 60, 100] }),
    row({ name: "rearUppercut", template: AutoMovieMotionHumanStrike.rearUppercut, region: "chin", params: aimed, distance:PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 60, 100] }),
    row({ name: "chainPunch", template: AutoMovieMotionHumanStrike.chainPunch, region: "sternum", params: aimed, distance:PUNCH, surface: socket("fistLeft") }),
    row({ name: "rearChainPunch", template: AutoMovieMotionHumanStrike.rearChainPunch, region: "sternum", params: aimed, distance:PUNCH, surface: socket("fistRight") }),
    row({ name: "backfist", template: AutoMovieMotionHumanStrike.backfist, region: "chin", params: aimed, distance:PUNCH, surface: skin("handBackLeft") }),
    row({ name: "hammerfist", template: AutoMovieMotionHumanStrike.hammerfist, region: "sternum", params: aimed, distance:PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 30, 90], falls: socket("fistRight") }),
    row({ name: "palmHeel", template: AutoMovieMotionHumanStrike.palmHeel, region: "chin", params: aimed, distance:PUNCH, surface: socket("palmRight"), elbow: ["rightLowerArm", 5, 25] }),
    // An elbow lands its point with the arm folded past 120 degrees.
    row({ name: "horizontalElbow", template: AutoMovieMotionHumanStrike.horizontalElbow, region: "chin", params: aimed, distance:CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120] }),
    row({ name: "risingElbow", template: AutoMovieMotionHumanStrike.risingElbow, region: "chin", params: aimed, distance:CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120] }),
    row({ name: "descendingElbow", template: AutoMovieMotionHumanStrike.descendingElbow, region: "chin", params: aimed, distance:CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], falls: skin("elbowRight") }),
    row({ name: "spinningElbow", template: AutoMovieMotionHumanStrike.spinningElbow, region: "chin", params: aimed, distance:CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120] }),
    row({ name: "spinningBackfist", template: AutoMovieMotionHumanStrike.spinningBackfist, region: "chin", params: aimed, distance:PUNCH, surface: skin("handBackRight") }),
    row({ name: "headbutt", template: AutoMovieMotionHumanStrike.headbutt, region: "noseBridge", params: aimed, distance:CLOSE, surface: skin("forehead") }),
    // The foot strikes land the heel, or the sole for the crescent, the stomp
    // and the sweep, and lift the striking foot off the floor.
    row({ name: "sideKick", template: AutoMovieMotionHumanStrike.sideKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("heelLeft"), lifts: "leftFoot" }),
    row({ name: "backKick", template: AutoMovieMotionHumanStrike.backKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("heelRight"), lifts: "rightFoot" }),
    row({ name: "hookKick", template: AutoMovieMotionHumanStrike.hookKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("heelLeft"), lifts: "leftFoot" }),
    row({ name: "crescentKick", template: AutoMovieMotionHumanStrike.crescentKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("soleRight"), lifts: "rightFoot" }),
    row({ name: "meiaLuaDeFrente", template: AutoMovieMotionHumanStrike.meiaLuaDeFrente, region: "abdomen", params: aimed, distance:KICK, surface: socket("soleRight"), lifts: "rightFoot" }),
    row({ name: "armada", template: AutoMovieMotionHumanStrike.armada, region: "abdomen", params: aimed, distance:KICK, surface: socket("heelRight"), lifts: "rightFoot" }),
    row({ name: "axeKick", template: AutoMovieMotionHumanStrike.axeKick, region: "sternum", params: aimed, distance:KICK, surface: socket("heelRight"), lifts: "rightFoot", falls: socket("heelRight") }),
    row({ name: "stomp", template: AutoMovieMotionHumanStrike.stomp, region: "footTopLeft", params: aimed, distance:CLOSE, surface: socket("soleRight"), falls: socket("soleRight") }),
    row({ name: "legSweep", template: AutoMovieMotionHumanStrike.legSweep, region: "heelRight", params: aimed, distance:CLOSE, surface: socket("soleLeft") }),
    row({ name: "spinningHookKick", template: AutoMovieMotionHumanStrike.spinningHookKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("heelRight"), lifts: "rightFoot" }),
    row({ name: "jumpingSideKick", template: AutoMovieMotionHumanStrike.jumpingSideKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("heelLeft"), lifts: "rightFoot" }),
    row({ name: "footStrike", template: AutoMovieMotionHumanStrike.footStrike, params: (at) => ({ technique: "side", leg: "lead", at }), region: "abdomen",distance:KICK, surface: socket("heelLeft"), lifts: "leftFoot" }),
    // The round kick drives the shin and the push kick the ball of the foot.
    row({ name: "roundKick", template: AutoMovieMotionHumanStrike.roundKick, region: "abdomen", params: aimed, distance:KICK, lifts: "rightFoot" }),
    row({ name: "switchKick", template: AutoMovieMotionHumanStrike.switchKick, region: "abdomen", params: aimed, distance:KICK, lifts: "leftFoot" }),
    row({ name: "kick", template: AutoMovieMotionHumanStrike.kick, params: (at) => ({ technique: "round", leg: "rear", at }), region: "abdomen",distance:KICK, lifts: "rightFoot" }),
    row({ name: "pushKick", template: AutoMovieMotionHumanStrike.pushKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("ballLeft"), lifts: "leftFoot" }),
    row({ name: "teep", template: AutoMovieMotionHumanStrike.teep, region: "abdomen", params: aimed, distance:KICK, surface: socket("ballRight"), lifts: "rightFoot" }),
    // A knee drives the knee into the target.
    row({ name: "leadKnee", template: AutoMovieMotionHumanStrike.leadKnee, region: "abdomen", params: aimed, distance:CLOSE, surface: skin("kneeLeft"), lifts: "leftFoot" }),
    row({ name: "rearKnee", template: AutoMovieMotionHumanStrike.rearKnee, region: "abdomen", params: aimed, distance:CLOSE, surface: skin("kneeRight"), lifts: "rightFoot" }),
    row({ name: "knee", template: AutoMovieMotionHumanStrike.knee, params: (at) => ({ leg: "rear", at }), region: "abdomen",distance:CLOSE, surface: skin("kneeRight"), lifts: "rightFoot" }),
    // A knee needs something to drive into: shadow work refuses on `at`.
    {
      name: "strike-knee-shadow",
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "knee",
        template: AutoMovieMotionHumanStrike.knee,
        params: { at: { kind: "none" } },
      }).node,
      promises: [{ type: "refuse", axis: "at" }],
    },
  ];
}

/**
 * One named strike thrown at the region of a partner who stands `distance`
 * metres ahead, facing back: it launches, lands and recovers in that order,
 * its striking surface meets the region at `impact`, the striking elbow there
 * lies in its technique's band, the striking foot is off the floor and a
 * striking point that comes down onto the target is lower than at the launch.
 */
function row<P>(props: {
  name: string;
  template: IAutoMovieMotionHumanTemplate<P>;
  params: (at: IAutoMovieMotionTargetPerson) => P;
  region: AutoMovieHumanoidRegion;
  distance: number;
  surface?: IMotionFeaturePoint;
  elbow?: readonly [bone: AutoMovieHumanoidBone, minimum: number, maximum?: number];
  lifts?: AutoMovieHumanoidBone;
  falls?: IMotionFeaturePoint;
}): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: props.name,
  });
  const impact: IMotionFeatureCase.Span = { type: "at", instants: [at("impact")] };
  const target: IAutoMovieMotionTargetPerson = {
    kind: "person",
    subject: "b",
    region: props.region,
  };
  return {
    name: `strike-row-${props.name}`,
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: props.distance }, yaw: 180 },
    ],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: props.name,
      template: props.template,
      params: props.params(target),
    }).node,
    promises: [
      { type: "order", instants: [at("launch"), at("impact"), at("recovered")] },
      ...(props.surface === undefined
        ? []
        : [
            {
              type: "meet",
              a: props.surface,
              b: { type: "region", subject: "b", region: props.region },
              during: impact,
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.elbow === undefined
        ? []
        : [
            {
              type: "bend",
              subject: "a",
              bone: props.elbow[0],
              axis: "flexion",
              during: impact,
              minimum: props.elbow[1],
              ...(props.elbow[2] === undefined ? {} : { maximum: props.elbow[2] }),
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.lifts === undefined
        ? []
        : [
            {
              type: "height",
              subject: "a",
              bones: [props.lifts],
              during: impact,
              minimum: 0,
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.falls === undefined
        ? []
        : [
            {
              type: "travel",
              point: props.falls,
              from: at("launch"),
              to: at("impact"),
              measure: "height",
              maximum: -AutoMovieCoreFilmTolerance.REFINEMENT,
            } satisfies IMotionFeaturePromise,
          ]),
    ],
  };
}

/** A strike's parameters that name its target alone. */
function aimed(at: IAutoMovieMotionTargetPerson): { at: IAutoMovieMotionTarget } {
  return { at };
}

/** A contact place of the striker. */
function socket(socket: AutoMovieHumanoidSocket): IMotionFeaturePoint {
  return { type: "socket", subject: "a", socket };
}

/** A place on the striker's skin. */
function skin(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", subject: "a", region };
}

/** Partner distances, root to root, metres: a punch's, inside it and a kick's. */
const PUNCH: number = 0.9;
const CLOSE: number = 0.55;
const KICK: number = 1;
