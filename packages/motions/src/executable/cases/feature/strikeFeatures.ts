import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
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
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 26, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
      ],
      composition: [
        guarded("a", { kind: "person", subject: "b", region: "sternum" }).play({
          id: "punch",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 34, column: 11 },
          ...AutoMovieMotionHumanStrike.punch({
            technique: "straight",
            at: { kind: "person", subject: "b", region: "sternum" },
          }),
        }),
        AutoMovieMotionHumanChain.subject("b"),
      ],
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
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 64, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 5, y: 0, z: 0 }, yaw: 270 },
      ],
      composition: [
        guarded("a").play({
          id: "punch",
          location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 72, column: 11 },
          ...AutoMovieMotionHumanStrike.punch({
            technique: "straight",
            at: { kind: "person", subject: "b", region: "sternum" },
          }),
        }),
        AutoMovieMotionHumanChain.subject("b"),
      ],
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
    row({ name: "footStrike", template: AutoMovieMotionHumanStrike.footStrike, params: (at) => ({ technique: "side", leg: "lead", at }) as const, region: "abdomen",distance:KICK, surface: socket("heelLeft"), lifts: "leftFoot" }),
    // The round kick drives the shin and the push kick the ball of the foot.
    row({ name: "roundKick", template: AutoMovieMotionHumanStrike.roundKick, region: "abdomen", params: aimed, distance:KICK, lifts: "rightFoot" }),
    row({ name: "switchKick", template: AutoMovieMotionHumanStrike.switchKick, region: "abdomen", params: aimed, distance:KICK, lifts: "leftFoot" }),
    row({ name: "kick", template: AutoMovieMotionHumanStrike.kick, params: (at) => ({ technique: "round", leg: "rear", at }) as const, region: "abdomen",distance:KICK, lifts: "rightFoot" }),
    row({ name: "pushKick", template: AutoMovieMotionHumanStrike.pushKick, region: "abdomen", params: aimed, distance:KICK, surface: socket("ballLeft"), lifts: "leftFoot" }),
    row({ name: "teep", template: AutoMovieMotionHumanStrike.teep, region: "abdomen", params: aimed, distance:KICK, surface: socket("ballRight"), lifts: "rightFoot" }),
    // A knee drives the knee into the target.
    row({ name: "leadKnee", template: AutoMovieMotionHumanStrike.leadKnee, region: "abdomen", params: aimed, distance:CLOSE, surface: skin("kneeLeft"), lifts: "leftFoot" }),
    row({ name: "rearKnee", template: AutoMovieMotionHumanStrike.rearKnee, region: "abdomen", params: aimed, distance:CLOSE, surface: skin("kneeRight"), lifts: "rightFoot" }),
    row({ name: "knee", template: AutoMovieMotionHumanStrike.knee, params: (at) => ({ leg: "rear", at }) as const, region: "abdomen",distance:CLOSE, surface: skin("kneeRight"), lifts: "rightFoot" }),
    // The close strike itself, with the lead arm instead of the rows' rear.
    row({ name: "closeStrike", template: AutoMovieMotionHumanStrike.closeStrike, params: (at) => ({ technique: "risingElbow", arm: "lead", at }) as const, region: "chin", distance: CLOSE, surface: skin("elbowLeft"), elbow: ["leftLowerArm", 120] }),
    // The guard is taken at `set` and held on planted feet.
    {
      name: "strike-guard",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 132, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "guard",
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 136, column: 9 },
        ...AutoMovieMotionHumanStrike.guard({ duration: 1.2, stance: "orthodox" }),
      }),
      promises: [
        { type: "order", instants: [own("guard", "set"), { type: "film", bound: "end" }] },
        ...stays(own("guard", "set"), { type: "film", bound: "end" }),
        { type: "end", base: "standing" },
      ],
    },
    // Each step moves both feet by its length, so two steps go twice as far.
    stepping("strike-step-one", 1),
    stepping("strike-step-two", 2),
    {
      name: "strike-stage-blade-footwork",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 150, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "footwork",
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 154, column: 9 },
        ...AutoMovieMotionHumanStrike.stageBladeFootwork({ style: "fencing", direction: "forward", distance: STEP }),
      }),
      promises: [
        {
          type: "order",
          instants: [
            own("footwork", "firstLift"),
            own("footwork", "firstSettle"),
            own("footwork", "followLift"),
            own("footwork", "followSettle"),
          ],
        },
        ...moves(STEP),
      ],
    },
    // A cover answers the jab placed at the defender, on the defender's clock.
    {
      name: "strike-defend-cover",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 173, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: PUNCH }, yaw: 180 },
      ],
      composition: AutoMovieMotionHumanChain.together([
        {
          chain: guarded("a", { kind: "person", subject: "b", region: "chin" }),
          playing: {
            id: "jab",
            location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 183, column: 13 },
            ...AutoMovieMotionHumanStrike.jab({ at: { kind: "person", subject: "b", region: "chin" } }),
          },
        },
        {
          chain: guarded("b", { kind: "person", subject: "a", region: "chin" }),
          playing: {
            id: "defend",
            location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 191, column: 13 },
            ...AutoMovieMotionHumanStrike.defend({ kind: "cover", against: "jab" }),
          },
        },
      ] as const),
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "b", event: "read", action: "defend" },
            { type: "event", subject: "b", event: "set", action: "defend" },
            { type: "event", subject: "b", event: "recovered", action: "defend" },
          ],
        },
      ],
    },
    // A defence against no placed strike is refused on `against`.
    {
      name: "strike-defend-unplaced",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 210, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: guarded("a").play({
        id: "defend",
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 214, column: 9 },
        ...AutoMovieMotionHumanStrike.defend({ kind: "cover", against: "jab" }),
      }),
      promises: [{ type: "refuse", axis: "against", value: "jab" }],
    },
    // A knee needs something to drive into: shadow work refuses on `at`.
    {
      name: "strike-knee-shadow",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 222, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: guarded("a").play({
        id: "knee",
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 226, column: 9 },
        ...AutoMovieMotionHumanStrike.knee({ at: { kind: "none" } }),
      }),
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
function row<P extends object>(props: {
  name: string;
  template: (params: P) => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;
  params: (at: IAutoMovieMotionTargetPerson) => NoInfer<P>;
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
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 266, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: props.distance }, yaw: 180 },
    ],
    composition: [
      guarded("a", target).play({
        id: props.name,
        location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 274, column: 9 },
        ...props.template(props.params(target)),
      }),
      AutoMovieMotionHumanChain.subject("b"),
    ],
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
              maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            } satisfies IMotionFeaturePromise,
          ]),
    ],
  };
}

/**
 * A fighter's chain opened with the guard, as the namespace asks a fight to
 * open, facing the partner's region when there is one.
 */
function guarded(
  subject: string,
  facing?: IAutoMovieMotionTargetPerson,
): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "guard",
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 341, column: 5 },
    ...AutoMovieMotionHumanStrike.guard({ duration: GUARD, ...(facing === undefined ? {} : { facing }) }),
  });
}

/** Seconds the opening guard is held before the first strike or step. */
const GUARD: number = 0.8;

/** An event of one of the performer's actions. */
function own(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** Both soles stay where they stand between two instants. */
function stays(
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", subject: "a", socket },
      from,
      to,
      measure: "floor",
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
    }),
  );
}

/** Both soles move `length` metres across the floor over the film. */
function moves(length: number): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", subject: "a", socket },
      from: { type: "film", bound: "start" },
      to: { type: "film", bound: "end" },
      measure: "floor",
      minimum: length - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: length + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    }),
  );
}

/** Steps forward `steps` times by the authored length, from the guard. */
function stepping(name: string, steps: number): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 390, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: guarded("a").play({
      id: "step",
      location: { file: "packages/motions/src/executable/cases/feature/strikeFeatures.ts", line: 394, column: 7 },
      ...AutoMovieMotionHumanStrike.step({ direction: "forward", steps, length: STEP }),
    }),
    promises: moves(STEP * steps),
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

/** A step's length, and a stage footwork's distance, metres. */
const STEP: number = 0.3;
