import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanGuard } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { strikeStage } from "../stage/strikeStage";
import { defenceFeatures } from "./defenceFeatures";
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
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
      ],
      get composition() {
        const lead: AutoMovieHumanSide = "left";
        return [
          guarded("a", lead).play({
            id: "punch",
            location: here(),
            ...Strike.punch({
              ...DEFAULT_STRAIGHT, lead, technique: "straight",
              target: { type: "site", entity: "b", site: "sternum" },
              outcome: { type: "land" },
            }),
          }),
          receive("punch"),
        ];
      },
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
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 5, y: 0, z: 0 }, yaw: 270 },
      ],
      get composition() {
        const lead: AutoMovieHumanSide = "left";
        return [
          guarded("a", lead).play({
            id: "punch",
            location: here(),
            ...Strike.punch({
              ...DEFAULT_STRAIGHT, lead, technique: "straight",
              target: { type: "site", entity: "b", site: "sternum" },
              outcome: { type: "land" },
            }),
          }),
          AutoMovieMotionHumanChain.subject("b"),
        ];
      },
      promises: [{ type: "refuse", axis: "elbow" }],
    },
    // The punches land the knuckles, and the straight, the hook, the uppercut
    // and the hammerfist each land the elbow at its own bend (IBA coaching
    // manual pp. 42 to 45, as `IAutoMovieMotionHumanPunch` records).
    row({
      name: "jab", lead: "left",
      play: (aim) => Strike.jab(aim),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 5, 25], comes: AHEAD,
    }),
    row({
      name: "jabSouthpaw", lead: "right",
      play: (aim) => Strike.jab(aim),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 5, 25], comes: AHEAD,
    }),
    row({
      name: "cross", lead: "left",
      play: (aim) => Strike.cross(aim),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 5, 25], comes: AHEAD,
    }),
    row({
      name: "leadHook", lead: "left",
      play: (aim) => Strike.leadHook(aim),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 70, 100], comes: TO_RIGHT,
    }),
    row({
      name: "rearHook", lead: "left",
      play: (aim) => Strike.rearHook(aim),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 70, 100], comes: TO_LEFT,
    }),
    row({
      name: "leadUppercut", lead: "left",
      play: (aim) => Strike.leadUppercut(aim),
      region: "chin", distance: PUNCH, surface: socket("fistLeft"), elbow: ["leftLowerArm", 60, 100], comes: UP,
    }),
    row({
      name: "rearUppercut", lead: "left",
      play: (aim) => Strike.rearUppercut(aim),
      region: "chin", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 60, 100], comes: UP,
    }),
    row({
      name: "chainPunch", lead: "left",
      play: (aim) => Strike.chainPunch(aim),
      region: "sternum", distance: PUNCH, surface: socket("fistLeft"), comes: AHEAD,
    }),
    row({
      name: "rearChainPunch", lead: "left",
      play: (aim) => Strike.rearChainPunch(aim),
      region: "sternum", distance: PUNCH, surface: socket("fistRight"), comes: AHEAD,
    }),
    row({
      name: "backfist", lead: "left",
      play: (aim) => Strike.backfist(aim),
      region: "chin", distance: PUNCH, surface: skin("handBackLeft"), comes: TO_LEFT,
    }),
    row({
      name: "hammerfist", lead: "left",
      play: (aim) => Strike.hammerfist(aim),
      region: "sternum", distance: PUNCH, surface: socket("fistRight"), elbow: ["rightLowerArm", 30, 90], falls: socket("fistRight"),
    }),
    row({
      name: "palmHeel", lead: "left",
      play: (aim) => Strike.palmHeel(aim),
      region: "chin", distance: PUNCH, surface: socket("palmRight"), elbow: ["rightLowerArm", 5, 25], comes: AHEAD,
    }),
    // An elbow lands its point with the arm folded past 120 degrees.
    row({
      name: "horizontalElbow", lead: "left",
      play: (aim) => Strike.horizontalElbow(aim),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], comes: TO_LEFT,
    }),
    row({
      name: "risingElbow", lead: "left",
      play: (aim) => Strike.risingElbow(aim),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], comes: UP,
    }),
    row({
      name: "descendingElbow", lead: "left",
      play: (aim) => Strike.descendingElbow(aim),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], falls: skin("elbowRight"),
    }),
    row({
      name: "spinningElbow", lead: "left",
      play: (aim) => Strike.spinningElbow(aim),
      region: "chin", distance: CLOSE, surface: skin("elbowRight"), elbow: ["rightLowerArm", 120], comes: TO_RIGHT, spins: { type: "joint", subject: "a", bone: "rightUpperArm" },
    }),
    row({
      name: "spinningBackfist", lead: "left",
      play: (aim) => Strike.spinningBackfist(aim),
      region: "chin", distance: PUNCH, surface: skin("handBackRight"), comes: TO_RIGHT, spins: { type: "joint", subject: "a", bone: "rightUpperArm" },
    }),
    row({
      name: "headbutt",
      play: (aim) => Strike.headbutt(aim),
      region: "noseBridge", distance: CLOSE, surface: skin("forehead"), comes: AHEAD,
    }),
    // The foot strikes land the heel, or the sole for the crescent, the stomp
    // and the sweep, and lift the striking foot off the floor.
    row({
      name: "sideKick", lead: "left",
      play: (aim) => Strike.sideKick(aim),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot", comes: AHEAD,
    }),
    row({
      name: "backKick", lead: "left",
      play: (aim) => Strike.backKick(aim),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot",
    }),
    row({
      name: "hookKick", lead: "left",
      play: (aim) => Strike.hookKick(aim),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot", comes: TO_LEFT,
    }),
    row({
      name: "crescentKick", lead: "left",
      play: (aim) => Strike.crescentKick(aim),
      region: "abdomen", distance: KICK, surface: socket("soleRight"), lifts: "rightFoot", comes: TO_LEFT,
    }),
    row({
      name: "meiaLuaDeFrente", lead: "left",
      play: (aim) => Strike.meiaLuaDeFrente(aim),
      region: "abdomen", distance: KICK, surface: socket("soleRight"), lifts: "rightFoot", comes: TO_LEFT,
    }),
    row({
      name: "armada", lead: "left",
      play: (aim) => Strike.armada(aim),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot", comes: TO_RIGHT, spins: { type: "joint", subject: "a", bone: "rightUpperArm" },
    }),
    row({
      name: "axeKick", lead: "left",
      play: (aim) => Strike.axeKick(aim),
      region: "sternum", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot", falls: socket("heelRight"),
    }),
    row({
      name: "stomp", lead: "left",
      play: (aim) => Strike.stomp(aim),
      region: "footTopLeft", distance: CLOSE, surface: socket("soleRight"), falls: socket("soleRight"),
    }),
    row({
      name: "legSweep", lead: "left",
      play: (aim) => Strike.legSweep(aim),
      region: "heelRight", distance: CLOSE, surface: socket("soleLeft"), comes: TO_RIGHT,
    }),
    row({
      name: "spinningHookKick", lead: "left",
      play: (aim) => Strike.spinningHookKick(aim),
      region: "abdomen", distance: KICK, surface: socket("heelRight"), lifts: "rightFoot", comes: TO_RIGHT, spins: { type: "joint", subject: "a", bone: "rightUpperArm" },
    }),
    row({
      name: "jumpingSideKick", lead: "left",
      play: (aim) => Strike.jumpingSideKick(aim),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "rightFoot",
    }),
    row({
      name: "footStrike", lead: "left",
      play: (aim) => Strike.footStrike({ technique: "side", leg: "lead", ...aim }),
      region: "abdomen", distance: KICK, surface: socket("heelLeft"), lifts: "leftFoot", comes: AHEAD,
    }),
    // The round kick drives the shin and the push kick the ball of the foot.
    row({
      name: "roundKick", lead: "left",
      play: (aim) => Strike.roundKick(aim),
      region: "abdomen", distance: KICK, lifts: "rightFoot", surface: skin("shinRight"), comes: AHEAD,
    }),
    row({
      name: "roundKickSouthpaw", lead: "right",
      play: (aim) => Strike.roundKick(aim),
      region: "abdomen", distance: KICK, lifts: "leftFoot", surface: skin("shinLeft"), comes: AHEAD,
    }),
    row({
      name: "switchKick", lead: "left",
      play: (aim) => Strike.switchKick(aim),
      region: "abdomen", distance: KICK, lifts: "leftFoot", surface: skin("shinLeft"), comes: AHEAD,
    }),
    row({
      name: "kick", lead: "left",
      play: (aim) => Strike.kick({ technique: "round", leg: "rear", ...aim }),
      region: "abdomen", distance: KICK, lifts: "rightFoot", surface: skin("shinRight"), comes: AHEAD,
    }),
    row({
      name: "pushKick", lead: "left",
      play: (aim) => Strike.pushKick(aim),
      region: "abdomen", distance: KICK, surface: socket("ballLeft"), lifts: "leftFoot", comes: AHEAD,
    }),
    row({
      name: "teep", lead: "left",
      play: (aim) => Strike.teep(aim),
      region: "abdomen", distance: KICK, surface: socket("ballRight"), lifts: "rightFoot", comes: AHEAD,
    }),
    // A knee drives the knee into the target.
    row({
      name: "leadKnee", lead: "left",
      play: (aim) => Strike.leadKnee(aim),
      region: "abdomen", distance: CLOSE, surface: skin("kneeLeft"), lifts: "leftFoot", comes: UP,
    }),
    row({
      name: "rearKnee", lead: "left",
      play: (aim) => Strike.rearKnee(aim),
      region: "abdomen", distance: CLOSE, surface: skin("kneeRight"), lifts: "rightFoot", comes: UP,
    }),
    row({
      name: "knee", lead: "left",
      play: (aim) => Strike.knee({ leg: "rear", ...aim }),
      region: "abdomen", distance: CLOSE, surface: skin("kneeRight"), lifts: "rightFoot", comes: UP,
    }),
    // The close strike itself, with the lead arm instead of the rows' rear.
    row({
      name: "closeStrike", lead: "left",
      play: (aim) => Strike.closeStrike({ technique: "risingElbow", arm: "lead", ...aim }),
      region: "chin", distance: CLOSE, surface: skin("elbowLeft"), elbow: ["leftLowerArm", 120], comes: UP,
    }),
    // Four fists follow each other along the midline onto one mark, left and right in turn.
    {
      name: "strike-chain-of-punches",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: PUNCH }, yaw: 180 },
      ],
      get composition() {
        const aim = { target: { type: "site", entity: "b", site: "sternum" }, lead: "left", outcome: { type: "land" } } as const;
        return [
          CHAIN.reduce(
            (chain, side, i) => chain.play({
              id: `chain${i + 1}`, location: here(),
              ...(side === "left" ? Strike.chainPunch(aim) : Strike.rearChainPunch(aim)),
            }),
            guarded("a", "left"),
          ),
          AutoMovieMotionHumanChain.subject("b"),
        ];
      },
      promises: [
        { type: "order", instants: CHAIN.map((_, i) => own(`chain${i + 1}`, "impact")) },
        ...CHAIN.map((side, i): IMotionFeaturePromise => ({
          type: "meet", a: socket(side === "left" ? "fistLeft" : "fistRight"), b: { type: "region", subject: "b", region: "sternum" },
          during: { type: "at", instants: [own(`chain${i + 1}`, "impact")] },
        })),
      ],
    },
    // The guard is taken at `set` and held on planted feet.
    {
      name: "strike-guard",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "guard",
          location: here(),
          ...Strike.fightingGuard({ lead: "left", hold: 0.6 }),
        });
      },
      promises: [
        { type: "order", instants: [own("guard", "set"), { type: "film", bound: "end" }] },
        ...stays(own("guard", "set"), { type: "film", bound: "end" }),
        // Both fists are ahead of the jaw and no lower than it, and the left foot is in front.
        ...(["Left", "Right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => {
          const during: IMotionFeatureCase.IBetween = { type: "between", from: own("guard", "set"), to: { type: "film", bound: "end" } };
          return [
            { type: "past", point: socket(`fist${side}`), of: skin(`jaw${side}`), along: AHEAD, minimum: 0.02, during },
            { type: "past", point: socket(`fist${side}`), of: skin(`jaw${side}`), along: UP, minimum: 0, during },
          ];
        }),
        {
          type: "past", point: socket("soleLeft"), of: socket("soleRight"), along: AHEAD,
          per: { measures: ["shoulderHalfWidth"] }, minimum: 2.2, maximum: 2.4,
          during: { type: "at", instants: [own("guard", "set")] },
        },
        { type: "end", base: "standing" },
      ],
    },
    // Each step moves both feet by its length, so two steps go twice as far.
    stepping("strike-step-one", 1, DEFAULT_ONE_STEP),
    stepping("strike-step-two", 2, DEFAULT_TWO_STEPS),
    ...(["left", "right"] as const).flatMap((lead) =>
      (["forward", "back", "left", "right"] as const).map((direction) => stepped(lead, direction))),
    ...defenceFeatures(),
    {
      name: "strike-stage-blade-footwork",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "footwork",
          location: here(),
          ...Strike.stageBladeFootwork(DEFAULT_BLADE),
        });
      },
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
    // A defence against no placed strike is refused on `against`.
    {
      name: "strike-defend-unplaced",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return guarded("a", "left").play({
          id: "defend",
          location: here(),
          ...Strike.defend({ kind: "cover", against: { performer: "b", action: "jab" } }),
        });
      },
      promises: [{ type: "refuse", axis: "against", value: "jab" }],
    },
    // A knee needs something to drive into: shadow work refuses on `at`.
    {
      name: "strike-knee-shadow",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition(): IMotionFeatureCase["composition"] {
        const lead: AutoMovieHumanSide = "left";
        return guarded("a", lead).play({
          id: "knee",
          location: here(),
          ...Strike.knee({
            leg: "rear",
            lead,
            target: AutoMovieMotionHumanGuard.opponent(),
            outcome: { type: "extend" },
          }),
        });
      },
      promises: [{ type: "refuse", axis: "at" }],
    },
  ];
}

/**
 * One named strike thrown at the region of a partner who stands `distance`
 * metres ahead, facing back: it launches, lands and recovers in that order,
 * its striking surface meets the region at `impact`, the striking elbow there
 * lies in its technique's band, the striking foot is off the floor and a
 * striking point that comes down onto the target is lower than at the chamber.
 */
function row(props: {
  name: string;
  lead?: "left" | "right";
  play: (aim: { target: IAutoMovieMotionFrameTargetSite; lead: "left" | "right"; outcome: { type: "land" } }) => IAutoMovieMotionHumanPlay;
  region: AutoMovieHumanoidRegion;
  distance: number;
  surface?: IMotionFeaturePoint;
  elbow?: readonly [bone: AutoMovieHumanoidBone, minimum: number, maximum?: number];
  lifts?: AutoMovieHumanoidBone;
  falls?: IMotionFeaturePoint;

  /** The way the striking surface comes from the chamber to the target. */
  comes?: IAutoMovieVector3;

  /** This point goes once around the hips on the way. */
  spins?: IMotionFeaturePoint;
}): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: props.name,
  });
  const impact: IMotionFeatureCase.Span = { type: "at", instants: [at("impact")] };
  const target: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "b", site: props.region };
  return {
    name: `strike-row-${props.name}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: props.distance }, yaw: 180 },
    ],
    get composition() {
      // The named lead and rear surfaces fix the stance except for a head strike.
      const lead: AutoMovieHumanSide = props.lead ?? "left";
      return [
        guarded("a", lead).play({
          id: props.name,
          location: here(),
          ...props.play({ target, lead, outcome: { type: "land" } }),
        }),
        receive(props.name),
      ];
    },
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
      ...(props.comes === undefined || props.surface === undefined
        ? []
        : [
            {
              type: "travel", point: props.surface, from: at("chamber"), to: at("impact"), along: props.comes, minimum: 0.03,
            } satisfies IMotionFeaturePromise,
          ]),
      ...(props.spins === undefined
        ? []
        : [
            {
              type: "circles", point: props.spins, about: { type: "joint", subject: "a", bone: "hips" }, along: UP, count: 1,
              during: { type: "between", from: at("launch"), to: at("recovered") },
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
              from: at("chamber"),
              to: at("impact"),
              measure: "height",
              maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            } satisfies IMotionFeaturePromise,
          ]),
    ],
  };
}

/** The partner remains on the independent target mark until the instant of impact. */
function receive(action: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("b").play({
    id: "receive",
    location: here(),
    ...Reaction.leanBack({
      lean: 7, shift: 0, rise: 0.12, hold: 0.08, recover: 0.12,
      recoil: { speed: 720, feet: { lift: 0.025, steps: [
        { side: "right", point: "sole", leave: "start", time: "end", target: soleForward("soleRight", -0.15) },
      ] } },
    }),
  }).sync({ type: "instant", performer: "a", anchor: action, calls: [], iterations: [], name: "impact" });
}

/** The fighter's guard, taken before the first strike or step. */
function guarded(subject: string, lead: AutoMovieHumanSide): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "guard",
    location: here(),
    ...Strike.fightingGuard({ lead, hold: 0.2 }),
  });
}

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

/** Measure each sole from the entered stance, excluding any preceding guard setup. */
function moves(length: number, from: IMotionFeatureCase.Instant = { type: "film", bound: "start" }): IMotionFeaturePromise[] {
  return (["soleLeft", "soleRight"] as const).map(
    (socket): IMotionFeaturePromise => ({
      type: "travel",
      point: { type: "socket", subject: "a", socket },
      from,
      to: { type: "film", bound: "end" },
      measure: "floor",
      minimum: length - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: length + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    }),
  );
}

/** Steps forward `steps` times by the authored length, from the guard. */
function stepping(name: string, steps: number, input: Strike.IStep): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return guarded("a", "left").play({
        id: "step",
        location: here(),
        ...Strike.step(input),
      });
    },
    promises: [
      ...stays(own("guard", "set"), own("step", input.timing.phases[0]!.name)),
      ...moves(STEP * steps, own("guard", "set")),
    ],
  };
}

/** One named step from either stance: both soles go the same way by the same length, and the stance stays as long. */
function stepped(lead: AutoMovieHumanSide, direction: "forward" | "back" | "left" | "right"): IMotionFeatureCase {
  const along: IAutoMovieVector3 = {
    x: direction === "left" ? 1 : direction === "right" ? -1 : 0, y: 0,
    z: direction === "forward" ? 1 : direction === "back" ? -1 : 0,
  };
  return {
    name: `strike-fighting-step-${lead}-${direction}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return guarded("a", lead).play({
        id: "step", location: here(), ...Strike.fightingStep({ direction, lead }),
      });
    },
    promises: [
      ...(["soleLeft", "soleRight"] as const).map((place): IMotionFeaturePromise => ({
        type: "travel", point: socket(place), from: own("guard", "set"), to: own("step", "set"), along,
        per: { measures: ["shoulderHalfWidth"] }, minimum: 1, maximum: 1.3,
      })),
      // The gloves stay above the shoulders.
      ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
        type: "past", point: socket(side === "left" ? "fistLeft" : "fistRight"), of: { type: "joint", bone: `${side}UpperArm` },
        along: { x: 0, y: 1, z: 0 }, minimum: 0.05,
        during: { type: "between", from: own("guard", "set"), to: { type: "film", bound: "end" } },
      })),
      { type: "end", base: "standing" },
    ],
  };
}

/** A contact place of the striker. */
function socket(socket: AutoMovieHumanoidSocket): IMotionFeaturePoint {
  return { type: "socket", subject: "a", socket };
}

/** A place on the striker's skin. */
function skin(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", subject: "a", region };
}

/** The hands of a chain of punches in turn. */
const CHAIN: readonly AutoMovieHumanSide[] = ["left", "right", "left", "right"];

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** The striker faces +Z, so its left is +X. */
const TO_LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const TO_RIGHT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** Partner distances, root to root, metres: a punch's, inside it and a kick's. */
const PUNCH: number = 0.9;
const CLOSE: number = 0.55;
const KICK: number = 1;

/** A step's length, and a stage footwork's distance, metres. */
const STEP: number = 0.3;

/** A level floor target advancing one sole forward by `distance` metres in the root frame. */
function soleForward(site: "soleLeft" | "soleRight", distance: number): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "of",
    x: { from: { type: "site", site } },
    y: { from: { type: "site", site } },
    z: { from: { type: "site", site }, metres: distance },
  };
}

/** A straight of the author's own: a short step in behind a fist that starts before the chin. */
const DEFAULT_STRAIGHT: Omit<Strike.IPunch, "target" | "outcome" | "lead" | "technique"> = {
  ...strikeStage.straight("left"),
  hand: "lead",
};

/** Build a synthetic authored forward guard-step plan of `steps` cycles. */
function guardSteps(steps: 1 | 2): Strike.IStep {
  if (steps === 1) {
    return {
      timing: {
        phases: [
          { name: "leadLift", length: 0.45, fixed: true },
          { name: "leadSet", length: 0.15, fixed: true },
          { name: "rearLift", length: 0.45, fixed: true },
          { name: "set", length: 0.25, fixed: true },
        ],
      },
      feet: {
        lift: 0.04,
        steps: [
          { side: "left", point: "sole", leave: "leadLift", time: "leadSet", target: soleForward("soleLeft", STEP) },
          { side: "right", point: "sole", forefoot: true, leave: "rearLift", time: "set", target: soleForward("soleRight", STEP) },
        ],
      },
      gloves: strikeStage.GLOVES,
      lead: "left",
    };
  }
  return {
    timing: {
      phases: [
        { name: "lead1Lift", length: 0.45, fixed: true },
        { name: "lead1Set", length: 0.15, fixed: true },
        { name: "rear1Lift", length: 0.45, fixed: true },
        { name: "rear1Set", length: 0.15, fixed: true },
        { name: "lead2Lift", length: 0.45, fixed: true },
        { name: "lead2Set", length: 0.15, fixed: true },
        { name: "rear2Lift", length: 0.45, fixed: true },
        { name: "set", length: 0.25, fixed: true },
      ],
    },
    feet: {
      lift: 0.04,
      steps: [
        { side: "left", point: "sole", leave: "lead1Lift", time: "lead1Set", target: soleForward("soleLeft", STEP) },
        { side: "right", point: "sole", forefoot: true, leave: "rear1Lift", time: "rear1Set", target: soleForward("soleRight", STEP) },
        { side: "left", point: "sole", leave: "lead2Lift", time: "lead2Set", target: soleForward("soleLeft", STEP * 2) },
        { side: "right", point: "sole", forefoot: true, leave: "rear2Lift", time: "set", target: soleForward("soleRight", STEP * 2) },
      ],
    },
    gloves: strikeStage.GLOVES,
    lead: "left",
  };
}

const DEFAULT_ONE_STEP: Strike.IStep = guardSteps(1);
const DEFAULT_TWO_STEPS: Strike.IStep = guardSteps(2);

/** Synthetic authored forward fencing blade footwork matching STEP. */
const DEFAULT_BLADE: Strike.IBladeFootwork = {
  first: "left",
  firstGoal: soleForward("soleLeft", STEP),
  followGoal: soleForward("soleRight", STEP),
  lift: 0.04,
  firstSeconds: 0.6,
  between: 0.2,
  followSeconds: 0.6,
  hold: 0.4,
  propCue: "firstSettle",
  trunk: {
    type: "trunkLean",
    props: {
      start: "firstLift",
      end: "followSettle",
      rise: { start: "firstLift", end: "firstSettle" },
      fall: { start: "followLift", end: "followSettle" },
      toward: { type: "heading", azimuth: 0 },
      angle: 4,
      share: "spine",
    },
  },
};
