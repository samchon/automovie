import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend, AutoMovieMotionHumanGuard } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, at, mutual, person, scene, sheathed }: typeof SceneBuild =
  SceneBuild;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** A fencing step's length, metres: within what an advance and a retreat accept for every site body (the smallest takes up to 0.366). */
const STEP: number = 0.35;

// Both kickboxers sidestep along the same side of the ring. Keep the
// distance independent of their individual stance widths and foot leads.
const RING_STEP: number = 0.12;

const HEAD: IAutoMovieMotionFrameTarget = { type: "link", link: "head" };

/** Region site on another performer, as a live frame target. */
function site(
  entity: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site: region };
}

/** Region site on the acting performer. */
function own(region: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return { type: "site", site: region };
}

/** Place relative to one hip joint in the performer's heading frame. */
function placeByHip(
  side: AutoMovieHumanSide,
  ahead: IAutoMovieMotionFrameTargetProportional.IDistance["shares"],
  up?: IAutoMovieMotionFrameTargetProportional.IDistance["shares"],
  yaw?: number,
): IAutoMovieMotionFrameTarget {
  const joint: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperLeg`,
  };
  return {
    type: "proportional",
    of: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from: joint },
      y: { from: joint },
      z: { from: joint },
      ...(yaw === undefined ? {} : { yaw }),
    },
    ...(up === undefined ? {} : { y: { shares: up } }),
    z: { shares: ahead },
  };
}

/** One glove's guard placement and elbow pole relative to the head. */
function glove(
  side: AutoMovieHumanSide,
  leads: boolean,
  style: IAutoMovieMotionHumanGuard.Style,
): { fist: IAutoMovieMotionFrameTarget; elbow: IAutoMovieMotionFrameTarget } {
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  const ear: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "earLeft" : "earRight",
  };
  const jaw: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "jawLeft" : "jawRight",
  };
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  return {
    fist:
      style === "boxing"
        ? {
            type: "proportional",
            of: HEAD,
            axes: "heading",
            x: {
              from: ear,
              shares: { forearmRadius: (leads ? -0.5 : 0.5) * outward },
            },
            y: { from: { type: "between", a: ear, b: jaw } },
            z: { from: jaw, shares: { forearmRadius: 1.5, forearm: 0.25 } },
          }
        : {
            type: "proportional",
            of: HEAD,
            axes: "heading",
            x: leads
              ? { from: shoulder }
              : { from: ear, shares: { forearmRadius: outward } },
            y: { from: ear },
            z: { from: jaw, shares: { forearmRadius: 2, forearm: 0.25 } },
          },
    elbow: {
      type: "proportional",
      of: HEAD,
      axes: "heading",
      x: { from: shoulder },
      y: { from: shoulder, shares: { upperArm: -0.8 } },
      z: { from: shoulder, shares: { upperArm: 0.5 } },
    },
  };
}

const GLOVES: Readonly<
  Record<
    IAutoMovieMotionHumanGuard.Style,
    SceneBuildTypes.ActionParams<"strikeGuard">["gloves"]
  >
> = {
  kickboxing: {
    left: {
      lead: glove("left", true, "kickboxing"),
      rear: glove("right", false, "kickboxing"),
    },
    right: {
      lead: glove("right", true, "kickboxing"),
      rear: glove("left", false, "kickboxing"),
    },
  },
  boxing: {
    left: {
      lead: glove("left", true, "boxing"),
      rear: glove("right", false, "boxing"),
    },
    right: {
      lead: glove("right", true, "boxing"),
      rear: glove("left", false, "boxing"),
    },
  },
};

/** Stance foot placement (IBA 1.15 shoulder widths, 15/45 deg toes). */
function stanceFoot(
  lead: AutoMovieHumanSide,
  side: AutoMovieHumanSide,
  facing?: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  const leads: boolean = side === lead;
  const toe: number = leads ? 15 : 45;
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "stance",
    ...(facing === undefined ? {} : { toward: facing }),
    x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    z: { shares: { shoulderHalfWidth: leads ? 1.15 : -1.15 } },
    yaw: lead === "left" ? -toe : toe,
  };
}

/** Set and hold a fighting guard for `duration` seconds. */
function strikeGuardParams(
  duration: number,
  style: IAutoMovieMotionHumanGuard.Style = "kickboxing",
  facing?: IAutoMovieMotionFrameTarget,
): SceneBuildTypes.ActionParams<"strikeGuard"> {
  const rearSeconds: number = duration <= 0.65 ? 0.25 : 0.3;
  const leadSeconds: number = duration <= 0.65 ? 0.25 : 0.3;
  const hold: number = Math.max(0.1, duration - rearSeconds - leadSeconds);
  return {
    targets: {
      left: {
        lead: stanceFoot("left", "left", facing),
        rear: stanceFoot("left", "right", facing),
        turn: -28,
      },
      right: {
        lead: stanceFoot("right", "right", facing),
        rear: stanceFoot("right", "left", facing),
        turn: 28,
      },
    },
    depth: { type: "knee", degrees: 30 },
    tuck: 10,
    lift: 0.05,
    lead: "left",
    gloves: GLOVES[style],
    rearSeconds,
    leadSeconds,
    hold,
  };
}

/** Step one or more times in the fighting stance behind the guard. */
function stepParams(
  direction: "forward" | "back" | "left" | "right",
  steps: number,
  length: number = 0.22,
  style: IAutoMovieMotionHumanGuard.Style = "kickboxing",
): SceneBuildTypes.ActionParams<"step"> {
  const first: AutoMovieHumanSide =
    direction === "forward" || direction === "left" ? "left" : "right";
  const second: AutoMovieHumanSide = first === "left" ? "right" : "left";
  const axis: "x" | "z" =
    direction === "left" || direction === "right" ? "x" : "z";
  const sign: 1 | -1 =
    direction === "forward" || direction === "left" ? 1 : -1;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
  const footfalls: IAutoMovieMotionHumanBase.IFootfall<string>[] = [];
  for (let i: number = 0; i < steps; i++) {
    const dist: number = sign * length * (i + 1);
    // A phase name marks its opening: each foot leaves there and lands as the
    // next phase opens.
    const lead: string = `lead${i + 1}`;
    const follow: string = `follow${i + 1}`;
    const land: string = i + 1 === steps ? "set" : `lead${i + 2}`;
    phases.push(
      { name: lead, length: 0.2, fixed: true, event: false },
      { name: follow, length: 0.2, fixed: true, event: false },
    );
    footfalls.push(
      {
        side: first,
        leave: lead,
        time: follow,
        point: "sole",
        target: {
          type: "proportional",
          of: {
            type: "site",
            site: first === "left" ? "soleLeft" : "soleRight",
          },
          axes: "stance",
          [axis]: { metres: dist },
        },
      },
      {
        side: second,
        leave: follow,
        time: land,
        point: "sole",
        target: {
          type: "proportional",
          of: {
            type: "site",
            site: second === "left" ? "soleLeft" : "soleRight",
          },
          axes: "stance",
          [axis]: { metres: dist },
        },
      },
    );
  }
  return {
    timing: { phases, names: { end: "set" } },
    feet: { steps: footfalls, lift: 0.05 },
    lead: "left",
    gloves: GLOVES[style],
  };
}

/** Protective cover fist goal in front of the face during a flinch. */
function flinchCover(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: { type: "site", site: "face" },
      x: { shares: { hand: side === "left" ? 0.5 : -0.5 } },
      y: { shares: { forearmRadius: 1, hand: 0.5 } },
      facing: { z: { x: 0, y: 0, z: -1 }, y: { x: 0, y: 1, z: 0 } },
    },
    align: "contact",
    track: "live",
  };
}

/** Flinch response with explicit protective posture and optional intensity. */
function flinchParams(
  target: IAutoMovieMotionTarget,
  intensity?: number,
): SceneBuildTypes.ActionParams<"flinch"> {
  return {
    target,
    rise: 0.2,
    recover: 0.4,
    lean: 11.25,
    duck: 15,
    shift: 0.03,
    left: flinchCover("left"),
    right: flinchCover("right"),
    ...(intensity === undefined ? {} : { intensity }),
  };
}

/** Hand blow parameters for jab, cross, hook or uppercut. */
function handBlow(options: {
  entity: string;
  region: AutoMovieHumanoidRegion;
  kind: "straight" | "leadHook" | "rearHook" | "uppercut";
  style: IAutoMovieMotionHumanGuard.Style;
  feint?: number;
  miss?: true;
  leadTelegraph?: true;
  /** The leading side; an orthodox left when absent. */
  lead?: AutoMovieHumanSide;
}): SceneBuildTypes.ActionParams<"jab"> {
  const { entity, region, kind, style, feint, miss, leadTelegraph, lead = "left" } = options;
  const bend: IAutoMovieMotionHumanReach.IElbow =
    kind === "leadHook" || kind === "rearHook"
      ? { type: "forearmLevel" }
      : kind === "uppercut"
        ? AutoMovieMotionHumanBend.arm("left", "hips", 0, 0)
        : { type: "strain" };
  const through =
    kind === "leadHook"
      ? { x: -1, y: -0.25, z: 0 }
      : kind === "rearHook"
        ? { x: 1, y: -0.25, z: 0 }
        : kind === "uppercut"
          ? { x: 0, y: -0.4, z: 0.9 }
          : { x: 0, y: -1, z: 0 };
  const outcome =
    feint !== undefined
      ? ({ type: "feint", share: feint } as const)
      : miss
        ? ({ type: "miss", clearance: 0.12 } as const)
        : ({ type: "stop" } as const);
  return {
    target: site(entity, region),
    outcome,
    speed: 6,
    through,
    windup: { bend },
    bend,
    gloves: GLOVES[style],
    preparation: 0.06,
    delivery: 0.25,
    followSeconds: feint === undefined ? 0.04 : 0,
    follow: feint === undefined ? 0.04 : 0,
    recovery: 0.35,
    body: { type: "entered", props: {} },
    tracking: "corrected",
    ...(feint === undefined && !miss ? { recourse: ["step"] } : {}),
    lead,
    telegraph: leadTelegraph ? 0.4 : 0.6,
  };
}

/** Round, switch or teep kick parameters keeping gloves up over planted support. */
function kickBlow(options: {
  entity: string;
  region: AutoMovieHumanoidRegion;
  kind: "round" | "switch" | "teep";
}): SceneBuildTypes.ActionParams<"roundKick"> {
  const { entity, region, kind } = options;
  const round: boolean = kind !== "teep";
  const side: AutoMovieHumanSide = kind === "switch" ? "left" : "right";
  const knee: IAutoMovieMotionFrameTarget = placeByHip(side, { thigh: 1 });
  return {
    target: site(entity, region),
    outcome: { type: "stop" },
    speed: round ? 11 : 8.5,
    through: { x: 0, y: -1, z: 0 },
    ...(round
      ? {}
      : {
          impact: 0.8,
          bend: {
            type: "pole",
            target: placeByHip(side, { thigh: 1 }, { thigh: 1 }),
          },
        }),
    windup: {
      target: placeByHip(side, { thigh: 1 }, { shank: round ? -0.7 : -1 }),
      bend: { type: "pole", target: knee },
    },
    preparation: round ? 0.22 : 0.2,
    delivery: round ? 0.11 : 0.13,
    followSeconds: 0.05,
    follow: 0.05,
    recovery: 0.65,
    body: { type: "entered", props: {} },
    layers: [
      AutoMovieMotionHumanGuard.hold({
        targets: GLOVES.kickboxing,
        start: "start",
        end: "end",
      }),
    ],
    // Both kickboxers stand orthodox, also where a step has left them level.
    lead: "left",
    telegraph: round ? 1 : 0.8,
  };
}

const CLEAR: IAutoMovieMotionFrameTargetProportional.IDistance = {
  shares: { headRadius: 1, handBreadth: 0.5 },
  metres: 0.05,
};

const CLEAR_AWAY: IAutoMovieMotionFrameTargetProportional.IDistance = {
  shares: { headRadius: -1, handBreadth: -0.5 },
  metres: -0.05,
};

function headCarry(
  place: Pick<IAutoMovieMotionFrameTargetProportional, "x" | "y" | "z">,
): IAutoMovieMotionHumanOperand {
  return {
    type: "trunkHead",
    props: {
      goal: {
        effector: { type: "head", point: "crown" },
        target: {
          type: "proportional",
          of: own("crown"),
          axes: "heading",
          ...place,
        },
      },
      lean: true,
      recourse: ["lower"],
      start: "read",
      time: "set",
      holdEnd: "release",
      end: "end",
    },
  };
}

function defendArm(
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanEffector,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanOperand {
  return {
    type: "reachArm",
    props: {
      side,
      stages: [
        {
          type: "goal",
          goal: { effector, target, align: "contact", track: "live" },
          start: "set",
          end: "release",
        },
      ],
      start: "read",
      back: "end",
    },
  };
}

function offerLimb(limb: AutoMovieHumanLimb): IAutoMovieMotionHumanOperand {
  return {
    type: "offerLimb",
    props: { limb, start: "read", end: "release" },
  };
}

function incomingArm(
  incoming: IAutoMovieMotionHumanSideRule,
  place: (
    side: AutoMovieHumanSide,
  ) => readonly [IAutoMovieMotionHumanEffector, IAutoMovieMotionFrameTarget],
): readonly [IAutoMovieMotionHumanOperand, ...IAutoMovieMotionHumanOperand[]] {
  return [
    {
      type: "sided",
      by: incoming,
      left: defendArm("left", ...place("left")),
      right: defendArm("right", ...place("right")),
    },
    {
      type: "sided",
      by: incoming,
      left: offerLimb("leftArm"),
      right: offerLimb("rightArm"),
    },
  ];
}

/** Build a striking defence against a placed strike on its reaction clock. */
function defendParams(
  kind: IAutoMovieMotionHumanDefend.Kind,
  performer: string,
  action: string,
  region: AutoMovieHumanoidRegion,
  movement: number = 0.22,
): SceneBuildTypes.ActionParams<"defend"> {
  const against: IAutoMovieMotionPerformance.IActionKey = { performer, action };
  const incoming: IAutoMovieMotionHumanSideRule = { type: "incoming", against };
  const response: readonly [
    IAutoMovieMotionHumanOperand,
    ...IAutoMovieMotionHumanOperand[],
  ] =
    kind === "slip"
      ? [
          {
            type: "sided",
            by: incoming,
            left: headCarry({ x: CLEAR }),
            right: headCarry({ x: CLEAR_AWAY }),
          },
        ]
      : kind === "sway"
        ? [headCarry({ z: CLEAR_AWAY })]
        : kind === "roll"
          ? [headCarry({ y: { shares: { headRadius: -2 } } })]
          : kind === "parry"
            ? incomingArm(incoming, (side) => [
                { type: "hand", side, surface: "palm" },
                {
                  type: "proportional",
                  of: own(region),
                  y: { shares: { forearm: 1 } },
                },
              ])
            : kind === "elbowBlock"
              ? incomingArm(incoming, (side) => [
                  { type: "elbow", side },
                  own(side === "left" ? "ribsLeft" : "ribsRight"),
                ])
              : kind === "highBlock"
                ? incomingArm(incoming, (side) => [
                    { type: "forearm", side, at: 0.5 },
                    own(side === "left" ? "templeLeft" : "templeRight"),
                  ])
                : kind === "check"
                  ? [
                      {
                        type: "sided",
                        by: incoming,
                        left: {
                          type: "reachLeg",
                          props: {
                            side: "left",
                            stages: [
                              {
                                type: "goal",
                                goal: {
                                  effector: { type: "knee", side: "left" },
                                  target: placeByHip("left", { thigh: 1 }, undefined, 24),
                                  track: "live",
                                },
                                start: "set",
                                end: "release",
                              },
                            ],
                            knee: {
                              type: "pole",
                              target: placeByHip("left", { thigh: 1 }, { thigh: 1 }, 24),
                            },
                            fold: 90,
                            start: "read",
                            back: "end",
                          },
                        },
                        right: {
                          type: "reachLeg",
                          props: {
                            side: "right",
                            stages: [
                              {
                                type: "goal",
                                goal: {
                                  effector: { type: "knee", side: "right" },
                                  target: placeByHip("right", { thigh: 1 }, undefined, -24),
                                  track: "live",
                                },
                                start: "set",
                                end: "release",
                              },
                            ],
                            knee: {
                              type: "pole",
                              target: placeByHip("right", { thigh: 1 }, { thigh: 1 }, -24),
                            },
                            fold: 90,
                            start: "read",
                            back: "end",
                          },
                        },
                      },
                      {
                        type: "sided",
                        by: incoming,
                        left: offerLimb("leftLeg"),
                        right: offerLimb("rightLeg"),
                      },
                    ]
                  : [
                      defendArm(
                        "left",
                        { type: "hand", side: "left", surface: "handBack" },
                        own("cheekLeft"),
                      ),
                      offerLimb("leftArm"),
                      defendArm(
                        "right",
                        { type: "hand", side: "right", surface: "handBack" },
                        own("cheekRight"),
                      ),
                      offerLimb("rightArm"),
                    ];
  return {
    kind,
    against,
    movement,
    hold: 0.15,
    recovery: 0.35,
    response,
  };
}

/**
 * A defence that follows the defender's own defence or strike, opened as its
 * strike is launched so the combination is met in time rather than late.
 *
 * @param kind The defence.
 * @param performer The attacker's subject id.
 * @param against The strike's anchor.
 * @param region The struck defender region.
 * @returns The defence.
 */
function answer(
  kind: SceneBuildTypes.ActionParams<"defend">["kind"],
  performer: string,
  against: string,
  region: AutoMovieHumanoidRegion,
): SceneBuild.Action {
  return act(
    "defend",
    defendParams(kind, performer, against, region),
    { sync: { of: against, event: "launch" } },
  );
}

/** Ringeck / Liechtenauer blade guard placements in arm-length shares. */
const BLADE_GUARDS: Readonly<
  Record<
    IAutoMovieMotionHumanSwordGuard.Guard,
    Readonly<Record<"hilt" | "point" | "edge", IAutoMovieMotionHumanSword.IParts>>
  >
> = {
  high: {
    hilt: { out: 0.05, up: 0.55, forward: 0.3 },
    point: { out: 0, up: 0.9, forward: -0.4 },
    edge: { out: 0, up: 0, forward: 1 },
  },
  shoulder: {
    hilt: { out: 0, up: 0.05, forward: 0.3 },
    point: { out: 0.1, up: 0.95, forward: -0.3 },
    edge: { out: 0, up: 0, forward: 1 },
  },
  middle: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 },
    point: { out: -0.1, up: 0.45, forward: 0.9 },
    edge: { out: 0, up: -1, forward: 0 },
  },
  low: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 },
    point: { out: 0, up: -0.55, forward: 0.85 },
    edge: { out: 0, up: -1, forward: 0 },
  },
  ox: {
    hilt: { out: 0.1, up: 0.3, forward: 0.3 },
    point: { out: -0.1, up: -0.1, forward: 1 },
    edge: { out: 0, up: 1, forward: 0 },
  },
  hanging: {
    hilt: { out: 0.15, up: 0.4, forward: 0.55 },
    point: { out: -0.35, up: -0.85, forward: 0.4 },
    edge: { out: 0, up: 1, forward: 0 },
  },
  tail: {
    hilt: { out: 0.15, up: -0.65, forward: 0.1 },
    point: { out: 0.1, up: -0.5, forward: -0.85 },
    edge: { out: 0, up: -1, forward: 0 },
  },
};

function guardGoal(
  guard: IAutoMovieMotionHumanSwordGuard.Guard,
  side: AutoMovieHumanSide = "right",
): IAutoMovieMotionFrameTarget {
  const { hilt, point, edge } = BLADE_GUARDS[guard];
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  const direct = (parts: IAutoMovieMotionHumanSword.IParts): IAutoMovieVector3 => ({
    x: side === "left" ? parts.out : -parts.out,
    y: parts.up,
    z: parts.forward,
  });
  const place: IAutoMovieVector3 = direct(hilt);
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: { from: shoulder, shares: { upperArm: place.x, forearm: place.x } },
    y: { from: shoulder, shares: { upperArm: place.y, forearm: place.y } },
    z: { from: shoulder, shares: { upperArm: place.z, forearm: place.z } },
    facing: { y: direct(point), z: direct(edge) },
  };
}

function enGardeParams(
  blade: string,
  duration: number,
): SceneBuildTypes.ActionParams<"enGarde"> {
  const raise: number = Math.min(0.5, duration * 0.5);
  return {
    blade,
    side: "right",
    goal: guardGoal("middle"),
    raise,
    hold: Math.max(0.1, duration - raise),
  };
}

function fencingGuardParams(
  blade: string,
  guard: IAutoMovieMotionHumanSwordGuard.Guard,
  duration: number,
): SceneBuildTypes.ActionParams<"fencingGuard"> {
  const raise: number = Math.min(0.5, duration * 0.5);
  return {
    blade,
    side: "right",
    guard,
    goal: guardGoal(guard),
    raise,
    hold: Math.max(0.1, duration - raise),
  };
}

/** Sabre advance or retreat (0.45 s cadence, 4 deg trunk follow). */
function sabreStep(
  direction: "forward" | "back",
  distance: number,
): SceneBuildTypes.ActionParams<"stageBladeFootwork"> {
  const first: AutoMovieHumanSide = direction === "forward" ? "left" : "right";
  const follow: AutoMovieHumanSide = first === "left" ? "right" : "left";
  const signed: number = direction === "forward" ? distance : -distance;
  const stepGoal = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    z: { metres: signed },
  });
  return {
    first,
    firstGoal: stepGoal(first),
    followGoal: stepGoal(follow),
    lift: 0.05,
    firstSeconds: 0.14,
    between: 0.03,
    followSeconds: 0.15,
    hold: 0.11,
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
}

/** One-step advance footwork attached to an advancing blade cut or riposte. */
function advanceFootwork(): IAutoMovieMotionHumanOperand {
  const stepGoal = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    z: { metres: 0.2 },
  });
  return {
    type: "footwork",
    props: {
      start: "start",
      end: "end",
      lift: 0.05,
      steps: [
        {
          side: "left",
          leave: "strokeStart",
          time: "stroke",
          point: "sole",
          target: stepGoal("left"),
        },
        {
          side: "right",
          leave: "stroke",
          time: "end",
          point: "sole",
          target: stepGoal("right"),
        },
      ],
    },
  };
}

/** Parried attack target standing a forearm short of the defender's region. */
function parriedTarget(
  entity: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: site(entity, region),
    axes: "world",
    toward: { type: "root" },
    z: { shares: { forearm: 1 } },
  };
}

/** Sabre high-outside line parry closing the guard line. */
function lineParry(blade: string): SceneBuildTypes.ActionParams<"parry"> {
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: "rightUpperArm",
  };
  return {
    blade,
    side: "right",
    axis: { from: "grip", to: "point", edge: "edge" },
    along: 1 / 6,
    line: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { shares: { chestBreadth: -0.5 } },
      y: { from: shoulder, shares: { upperArm: -1 } },
      z: { from: shoulder, shares: { forearm: 1 } },
      facing: {
        z: { x: 0, y: 1, z: 0 },
        y: { x: -1, y: 0, z: 0 },
      },
    },
    approach: 0.3,
    hold: 0.3,
  };
}

/** Partner sabre parry meeting the incoming blade's foible (5/6) on own forte (1/6). */
function partnerParry(
  blade: string,
  performer: string,
  action: string,
  hold: number = 0.25,
): SceneBuildTypes.ActionParams<"parry"> {
  return {
    blade,
    side: "right",
    axis: { from: "grip", to: "point", edge: "edge" },
    along: 1 / 6,
    line: { against: { performer, action }, share: 5 / 6 },
    approach: 0.3,
    hold,
  };
}

/**
 * The long combat bouts: two performers trading strikes, defences and
 * footwork in one exchange after another.
 *
 * An answer names only an action composed before it, and the first
 * performer's chain is composed before the second's. So the first performer
 * leads: the second's defences answer the leader's strikes by their anchors,
 * and the second's counters are synced onto the leader's own reactions (a
 * held guard, a flinch, a step away, a fall), so each blow arrives as the
 * leader blocks or sells it. The wrestlers' exchange is the grappling
 * mutual's, whose two roles share one clock.
 */
export const SCENES_BOUTS: readonly IScene[] = [
  scene(
    {
      id: "kickboxing-round",
      title: "Kickboxing round",
      summary:
        "Two kickboxers trade combinations and counters until a head kick knocks one down.",
      setting: "combat",
      roles: { red: "kickboxer", blu: "kickboxer" },
      needs: [],
      view: "side",
    },
    "kickboxing-round",
    [
      // Both elite, opening a shuffle apart: Ren presses behind a feint and
      // a Dutch combination that ends in a low kick; Kai sways from the feint,
      // parries the jab, covers the cross, checks the low kick and counters;
      // Ren answers, then feints, digs the liver and ends it with a head kick.
      person(
        "red",
        "m1",
        0,
        0,
        0,
        [
          act("strikeGuard", strikeGuardParams(0.6, "kickboxing", site("blu", "face"))),
          act("step", stepParams("right", 2, RING_STEP)),
          act(
            "flinch",
            flinchParams(at("blu", "handBackLeft"), 0.3),
            { anchor: "kr-lean" },
          ),
          act("step", stepParams("forward", 3, RING_STEP)),
          act(
            "jab",
            handBlow({
              entity: "blu",
              region: "face",
              kind: "straight",
              style: "kickboxing",
              feint: 0.4,
              leadTelegraph: true,
            }),
            { anchor: "kr-feint" },
          ),
          act(
            "jab",
            handBlow({
              entity: "blu",
              region: "face",
              kind: "straight",
              style: "kickboxing",
              leadTelegraph: true,
            }),
            { anchor: "kr-jab" },
          ),
          act(
            "cross",
            handBlow({
              entity: "blu",
              region: "chin",
              kind: "straight",
              style: "kickboxing",
            }),
            { anchor: "kr-cross" },
          ),
          act(
            "leadHook",
            handBlow({
              entity: "blu",
              region: "jawRight",
              kind: "leadHook",
              style: "kickboxing",
            }),
            { anchor: "kr-hook" },
          ),
          act(
            "roundKick",
            kickBlow({ entity: "blu", region: "thighOuterLeft", kind: "round" }),
            { anchor: "kr-low" },
          ),
          // Kai's counters land on Ren's guard and braced guard: Ren is
          // composed first, so Kai's strikes are timed to these instants.
          act(
            "strikeGuard",
            strikeGuardParams(0.6, "kickboxing"),
            { anchor: "kr-shell" },
          ),
          act(
            "strikeGuard",
            // Kai hits 1.3 s into this guard. Allow the novice kick to
            // recoil before the roll starts with Ren's counter.
            strikeGuardParams(2.5, "kickboxing"),
            { anchor: "kr-brace" },
          ),
          act(
            "rearHook",
            handBlow({
              entity: "blu",
              region: "jawLeft",
              kind: "rearHook",
              style: "kickboxing",
            }),
            { anchor: "kr-counter" },
          ),
          act("strikeGuard", strikeGuardParams(0.8, "kickboxing")),
          act(
            "flinch",
            flinchParams(at("blu", "soleRight"), 0.9),
            { anchor: "kr-teeped" },
          ),
          // Give Kai time to recover the teep before the next high block.
          act("strikeGuard", strikeGuardParams(0.8, "kickboxing")),
          // Ren closes the remaining distance after Kai's recoil. The
          // shin meets the temple before the ankle reaches full extension.
          act("step", stepParams("forward", 2, RING_STEP)),
          act(
            "jab",
            handBlow({
              entity: "blu",
              region: "face",
              kind: "straight",
              style: "kickboxing",
              feint: 0.5,
              leadTelegraph: true,
            }),
            { anchor: "kr-feint2" },
          ),
          act(
            "leadHook",
            handBlow({
              entity: "blu",
              region: "liver",
              kind: "leadHook",
              style: "kickboxing",
            }),
            { anchor: "kr-body" },
          ),
          act(
            "roundKick",
            kickBlow({ entity: "blu", region: "templeLeft", kind: "round" }),
            { anchor: "kr-ko" },
          ),
          act("cheer", SCENE_GESTURES.cheer),
        ],
        "elite",
      ),
      person(
        "blu",
        "m2",
        0,
        // Keep the opening exchange one shuffle nearer than the long
        // approach so Kai can recover the moving miss into his guard.
        8 * RING_STEP,
        180,
        [
          act("strikeGuard", strikeGuardParams(0.6, "kickboxing", site("red", "face"))),
          act("step", stepParams("left", 2, RING_STEP)),
          act(
            "jab",
            handBlow({
              entity: "red",
              region: "face",
              kind: "straight",
              style: "kickboxing",
              miss: true,
              leadTelegraph: true,
            }),
            { sync: { of: "kr-lean", event: "stroke", align: "impact" } },
          ),
          answer("sway", "red", "kr-feint", "face"),
          answer("parry", "red", "kr-jab", "face"),
          answer("cover", "red", "kr-cross", "chin"),
          answer("check", "red", "kr-low", "thighOuterLeft"),
          act(
            "cross",
            handBlow({
              entity: "red",
              region: "chin",
              kind: "straight",
              style: "kickboxing",
            }),
            { sync: { of: "kr-shell", event: "set", align: "impact" } },
          ),
          act(
            "switchKick",
            kickBlow({ entity: "red", region: "thighOuterRight", kind: "switch" }),
            {
              sync: {
                of: "kr-brace",
                event: "start",
                offset: 1.3,
                align: "impact",
              },
            },
          ),
          answer("roll", "red", "kr-counter", "jawLeft"),
          act(
            "teep",
            kickBlow({ entity: "red", region: "abdomen", kind: "teep" }),
            { sync: { of: "kr-teeped", event: "start", align: "impact" } },
          ),
          answer("highBlock", "red", "kr-feint2", "face"),
          act(
            "flinch",
            flinchParams(at("red", "handBackLeft"), 0.8),
            { sync: { of: "kr-body", event: "impact" } },
          ),
          act(
            "knockdown",
            { seated: 0.45, roll: 0.65, hold: 2 },
            { sync: { of: "kr-ko", event: "impact" } },
          ),
        ],
        "elite",
      ),
    ],
  ),
  scene(
    {
      id: "boxing-counters",
      title: "Boxing counters",
      summary:
        "Two boxers trade combinations; most are slipped, blocked or rolled, and one cross lands.",
      setting: "combat",
      roles: { ana: "boxer", bea: "boxer" },
      needs: [],
      view: "side",
    },
    "boxing-counters",
    [
      person("ana", "f1", 0, 0, 0, [
        act("strikeGuard", strikeGuardParams(1, "boxing", site("bea", "face"))),
        act("step", stepParams("forward", 1, 0.22, "boxing")),
        act(
          "jab",
          handBlow({
            entity: "bea",
            region: "face",
            kind: "straight",
            style: "boxing",
            leadTelegraph: true,
          }),
          { anchor: "ba-jab1" },
        ),
        act(
          "jab",
          handBlow({
            entity: "bea",
            region: "face",
            kind: "straight",
            style: "boxing",
            leadTelegraph: true,
          }),
          { anchor: "ba-jab2" },
        ),
        act(
          "cross",
          handBlow({
            entity: "bea",
            region: "chin",
            kind: "straight",
            style: "boxing",
          }),
          { anchor: "ba-cross" },
        ),
        act(
          "leadHook",
          handBlow({
            entity: "bea",
            region: "liver",
            kind: "leadHook",
            style: "boxing",
          }),
          { anchor: "ba-body" },
        ),
        act(
          "leadHook",
          handBlow({
            entity: "bea",
            region: "jawRight",
            kind: "leadHook",
            style: "boxing",
          }),
          { anchor: "ba-hook" },
        ),
        act(
          "strikeGuard",
          strikeGuardParams(1.2, "boxing"),
          { anchor: "ba-shell" },
        ),
        act(
          "flinch",
          flinchParams(at("bea", "handBackRight"), 0.4),
          { anchor: "ba-lean" },
        ),
        act(
          "cross",
          handBlow({
            entity: "bea",
            region: "chin",
            kind: "straight",
            style: "boxing",
          }),
          { anchor: "ba-counter" },
        ),
        act("step", stepParams("left", 1, 0.14, "boxing")),
        act(
          "jab",
          handBlow({
            entity: "bea",
            region: "abdomen",
            kind: "straight",
            style: "boxing",
            leadTelegraph: true,
          }),
          { anchor: "ba-jab3" },
        ),
        act(
          "leadUppercut",
          handBlow({
            entity: "bea",
            region: "chin",
            kind: "uppercut",
            style: "boxing",
          }),
          { anchor: "ba-up" },
        ),
        act(
          "rearHook",
          handBlow({
            entity: "bea",
            region: "jawLeft",
            kind: "rearHook",
            style: "boxing",
          }),
          { anchor: "ba-rhook" },
        ),
        act(
          "strikeGuard",
          strikeGuardParams(2.8, "boxing"),
          { anchor: "ba-shell2" },
        ),
        act(
          "flinch",
          flinchParams(at("bea", "handBackLeft"), 0.4),
          { anchor: "ba-lean2" },
        ),
        act(
          "cross",
          handBlow({
            entity: "bea",
            region: "chin",
            kind: "straight",
            style: "boxing",
          }),
          { anchor: "ba-fin1" },
        ),
        act(
          "leadHook",
          handBlow({
            entity: "bea",
            region: "jawRight",
            kind: "leadHook",
            style: "boxing",
          }),
          { anchor: "ba-fin2" },
        ),
        act("step", stepParams("back", 1, 0.22, "boxing")),
        act("strikeGuard", strikeGuardParams(1.5, "boxing")),
      ]),
      person("bea", "f2", 0, 1.25, 180, [
        act("strikeGuard", strikeGuardParams(1.4, "boxing", site("ana", "face"))),
        act("defend", defendParams("parry", "ana", "ba-jab1", "face")),
        answer("slip", "ana", "ba-jab2", "face"),
        answer("sway", "ana", "ba-cross", "chin"),
        answer("elbowBlock", "ana", "ba-body", "liver"),
        answer("roll", "ana", "ba-hook", "jawRight"),
        act(
          "jab",
          handBlow({
            entity: "ana",
            region: "face",
            kind: "straight",
            style: "boxing",
            leadTelegraph: true,
          }),
          {
            sync: {
              of: "ba-shell",
              event: "set",
              offset: 0.2,
              align: "impact",
            },
          },
        ),
        act(
          "rearHook",
          handBlow({
            entity: "ana",
            region: "jawLeft",
            kind: "rearHook",
            style: "boxing",
            miss: true,
          }),
          { sync: { of: "ba-lean", event: "stroke", align: "impact" } },
        ),
        act(
          "flinch",
          flinchParams(at("ana", "handBackRight"), 0.6),
          { sync: { of: "ba-counter", event: "impact" } },
        ),
        act("defend", defendParams("elbowBlock", "ana", "ba-jab3", "abdomen")),
        answer("cover", "ana", "ba-up", "chin"),
        answer("roll", "ana", "ba-rhook", "jawLeft"),
        act("step", stepParams("right", 1, 0.14, "boxing")),
        act(
          "jab",
          handBlow({
            entity: "ana",
            region: "face",
            kind: "straight",
            style: "boxing",
            leadTelegraph: true,
          }),
          {
            sync: {
              of: "ba-shell2",
              event: "set",
              offset: 1.0,
              align: "impact",
            },
          },
        ),
        act(
          "cross",
          handBlow({
            entity: "ana",
            region: "sternum",
            kind: "straight",
            style: "boxing",
          }),
          {
            sync: {
              of: "ba-shell2",
              event: "set",
              offset: 1.65,
              align: "impact",
            },
          },
        ),
        act(
          "leadHook",
          handBlow({
            entity: "ana",
            region: "jawRight",
            kind: "leadHook",
            style: "boxing",
            miss: true,
          }),
          { sync: { of: "ba-lean2", event: "stroke", align: "impact" } },
        ),
        answer("cover", "ana", "ba-fin1", "chin"),
        answer("cover", "ana", "ba-fin2", "jawRight"),
        act("step", stepParams("back", 1, 0.22, "boxing")),
        act("strikeGuard", strikeGuardParams(1.5, "boxing")),
      ]),
    ],
  ),
  scene(
    {
      id: "wrestling-scramble",
      title: "Wrestling scramble",
      summary:
        "Two screen wrestlers circle and rehearse two signals, ending with a separately timed floor reaction.",
      setting: "combat",
      roles: { red: "wrestler", blue: "wrestler" },
      needs: [],
      skill: "novice",
    },
    "wrestling-scramble",
    [
      person("red", "m1", 0, -0.21, 0, [
        act("stand", { hold: 0.4, sway: 0 }),
        act("step", stepParams("left", 1, 0.25)),
        act("step", stepParams("right", 1, 0.25)),
        act("crouch", {
          depth: { type: "knee", degrees: 100 },
          pitch: 34.7,
          descend: 1.0,
          hold: 0.8,
          ascend: 1.0,
        }),
        act("step", stepParams("forward", 1, 0.2)),
        act("step", stepParams("back", 1, 0.2)),
        act("step", stepParams("right", 1, 0.25)),
        act("step", stepParams("left", 1, 0.25)),
        act("step", stepParams("forward", 1, 0.2)),
        act("step", stepParams("back", 1, 0.2)),
        act("step", stepParams("left", 1, 0.25)),
        act("step", stepParams("right", 1, 0.25)),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
      person("blue", "m2", -0.46, 0.9, 165, [
        act("stand", { hold: 0.4, sway: 0 }),
        act("step", stepParams("right", 1, 0.25)),
        act("step", stepParams("left", 1, 0.25)),
        act("crouch", {
          depth: { type: "knee", degrees: 100 },
          pitch: 34.7,
          descend: 1.0,
          hold: 0.8,
          ascend: 1.0,
        }),
        act("step", stepParams("back", 1, 0.2)),
        act("step", stepParams("forward", 1, 0.2)),
        act("step", stepParams("left", 1, 0.25)),
        act("step", stepParams("right", 1, 0.25)),
        act("step", stepParams("back", 1, 0.2)),
        act("step", stepParams("forward", 1, 0.2)),
        act("step", stepParams("right", 1, 0.25)),
        act("step", stepParams("left", 1, 0.25)),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
    ],
    [],
    [
      mutual({
        name: "grappling",
        cast: { initiator: "red", receiver: "blue" },
        params: {
          approach: 0.4,
          hold: 0.6,
          withdraw: 0.4,
          blocking: {
            initiator: { blocking: { type: "dip", depth: 0.2, pitch: 12 } },
            responder: { blocking: { type: "denied" } },
          },
        },
      }),
      mutual({
        name: "grappling",
        cast: { initiator: "red", receiver: "blue" },
        params: {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          blocking: {
            initiator: {
              blocking: { type: "dip", depth: 0.25, pitch: 18 },
              contact: {
                side: "right",
                target: site("blue", "thighOuterLeft"),
              },
            },
            responder: { blocking: { type: "turn", degrees: -20 } },
          },
        },
      }),
    ],
  ),
  scene(
    {
      id: "sabre-bout",
      title: "Sabre bout",
      summary:
        "Two fencers draw sabres; one lands a counter-riposte, then void-steps away from a riposte.",
      setting: "combat",
      roles: { red: "fencer", blu: "fencer" },
      needs: [],
      view: "side",

      // The alternate cast cannot hold the flank parry at these marks.
      bodySwap: false,
    },
    "sabre-bout",
    [
      person("red", "m1", 0, 0, 0, [
        act("pickUp", {
          prop: "sabreR",
          handle: "grip",
          hand: "right",
          lift: 0.15,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", enGardeParams("sabreR", 0.8)),
        act("stageBladeFootwork", sabreStep("forward", STEP)),
        act(
          "strikeCut",
          {
            blade: "sabreR",
            side: "right",
            target: parriedTarget("blu", "crown"),
            outcome: { type: "extend" },
            speed: 8,
            swing: 110,
            windup: { target: guardGoal("high") },
            windupSeconds: 0.2,
            delivery: 0.24,
            follow: 0,
            followSeconds: 0,
            recovery: 0.35,
            footwork: advanceFootwork(),
          },
          { anchor: "sb-head" },
        ),
        act(
          "strikeCut",
          {
            blade: "sabreR",
            side: "right",
            target: parriedTarget("blu", "ribsLeft"),
            outcome: { type: "extend" },
            speed: 8,
            swing: 110,
            windup: { target: guardGoal("high") },
            windupSeconds: 0.2,
            delivery: 0.24,
            follow: 0,
            followSeconds: 0,
            recovery: 0.35,
            footwork: advanceFootwork(),
          },
          { anchor: "sb-flank" },
        ),
        act("enGarde", enGardeParams("sabreR", 0.6)),
        act("parry", lineParry("sabreR"), { anchor: "sb-close" }),
        act(
          "riposte",
          {
            blade: "sabreR",
            side: "right",
            target: site("blu", "chestRight"),
            outcome: { type: "land" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0.04,
            followSeconds: 0.05,
            recovery: 0.45,
          },
          { anchor: "sb-touch" },
        ),
        act("stageBladeFootwork", sabreStep("back", STEP)),
        act("fencingGuard", fencingGuardParams("sabreR", "ox", 1)),
        act("stageBladeFootwork", sabreStep("forward", STEP)),
        act("strikeCut", {
          blade: "sabreR",
          side: "right",
          target: site("blu", "shoulderLeft"),
          outcome: { type: "feint", share: 0.5 },
          speed: 8,
          swing: 110,
          windup: { target: guardGoal("high") },
          windupSeconds: 0.2,
          delivery: 0.24,
          follow: 0,
          followSeconds: 0,
          recovery: 0.35,
        }),
        act(
          "lunge",
          {
            blade: "sabreR",
            side: "right",
            lead: "left",
            travel: STEP,
            target: parriedTarget("blu", "chestLeft"),
            outcome: { type: "extend" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0,
            followSeconds: 0,
            recovery: 0.45,
          },
          { anchor: "sb-lunge" },
        ),
        act("enGarde", enGardeParams("sabreR", 2.4)),
        act(
          "stageBladeFootwork",
          sabreStep("back", 0.3),
          { anchor: "sb-hit" },
        ),
        act("fencingGuard", fencingGuardParams("sabreR", "low", 1.6)),
      ]),
      person("blu", "m2", 0, 1.55, 180, [
        act("pickUp", {
          prop: "sabreB",
          handle: "grip",
          hand: "right",
          lift: 0.15,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", enGardeParams("sabreB", 0.8)),
        act(
          "parry",
          partnerParry("sabreB", "red", "sb-head"),
          { sync: { of: "sb-head", align: "stroke" } },
        ),
        act(
          "parry",
          partnerParry("sabreB", "red", "sb-flank"),
          { sync: { of: "sb-flank", align: "stroke" } },
        ),
        act(
          "riposte",
          {
            blade: "sabreB",
            side: "right",
            target: parriedTarget("red", "chestRight"),
            outcome: { type: "extend" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0,
            followSeconds: 0,
            recovery: 0.45,
          },
          { sync: { of: "sb-close", event: "stroke", align: "stroke" } },
        ),
        act(
          "flinch",
          flinchParams(at("red", "palmRight"), 0.5),
          { sync: { of: "sb-touch" } },
        ),
        act("fencingGuard", fencingGuardParams("sabreB", "high", 1)),
        act("fencingGuard", fencingGuardParams("sabreB", "middle", 1.2)),
        act(
          "parry",
          partnerParry("sabreB", "red", "sb-lunge", 0),
          { sync: { of: "sb-lunge", align: "stroke" } },
        ),
        act(
          "riposte",
          {
            blade: "sabreB",
            side: "right",
            target: site("red", "chestLeft"),
            outcome: { type: "land" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0.04,
            followSeconds: 0.05,
            recovery: 0.45,
            footwork: advanceFootwork(),
          },
          { sync: { of: "sb-hit", event: "start", align: "stroke" } },
        ),
        act("stageBladeFootwork", sabreStep("back", STEP)),
        act("enGarde", enGardeParams("sabreB", 1.4)),
      ]),
    ],
    [
      {
        ...sheathed("sabreR", "sabre", "red", "left"),
        params: { bladeLength: 0.835, bladeWidth: 0.036, hiltLength: 0.135, balance: 0.14 },
      },
      {
        ...sheathed("sabreB", "sabre", "blu", "left"),
        params: { bladeLength: 0.835, bladeWidth: 0.036, hiltLength: 0.135, balance: 0.14 },
      },
    ],
  ),
  scene(
    {
      id: "stage-brawl",
      title: "Stage brawl",
      summary:
        "Two brawlers trade a grab, slaps, a shove and a push kick until a hook drops one.",
      setting: "combat",
      roles: { rex: "brawler", ned: "brawler" },
      needs: [],
      view: "side",
    },
    "stage-brawl",
    [
      // Rex leads and sells: Ned's strikes are synced onto Rex's reactions.
      person("rex", "m2", 0, 0, 0, [
        act(
          "touch",
          {
            approach: 0.35,
            hold: 0.4,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "palm",
                target: site("ned", "upperArmRight"),
              },
            ],
          },
          { anchor: "br-grab" },
        ),
        act(
          "touch",
          {
            approach: 0.3,
            hold: 0.12,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "palm",
                shape: "flat",
                target: site("ned", "cheekLeft"),
                miss: {
                  position: { x: 0, y: 0.09, z: 0 },
                  rotation: IDENTITY_ROTATION,
                },
              },
            ],
          },
          { anchor: "br-slap" },
        ),
        act("stand", { hold: 0.7 }),
        act(
          "give",
          {
            target: at("ned", "handBackRight"),
            part: "trunk",
            way: "away",
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            lean: 11.25,
            shift: 0.05,
          },
          { anchor: "br-sold" },
        ),
        act(
          "touch",
          {
            approach: 0.3,
            hold: 0.25,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "palm",
                shape: "flat",
                target: site("ned", "chestLeft"),
              },
              {
                side: "left",
                surface: "palm",
                shape: "flat",
                target: site("ned", "chestRight"),
              },
            ],
          },
          { anchor: "br-shove" },
        ),
        act("stand", { hold: 0.1 }),
        act(
          "rearHook",
          handBlow({
            entity: "ned",
            region: "jawLeft",
            kind: "rearHook",
            style: "kickboxing",
            miss: true,
            lead: "left",
          }),
          { anchor: "br-swing" },
        ),
        act("step", stepParams("back", 1, 0.3)),
        act("strikeGuard", strikeGuardParams(1, "kickboxing", site("ned", "face"))),
        act(
          "flinch",
          flinchParams(at("ned", "soleRight"), 0.9),
          { anchor: "br-pushed" },
        ),
        act("step", stepParams("back", 1, 0.3)),
        act("step", stepParams("forward", 1, 0.3)),
        act(
          "knockdown",
          { seated: 0.45, roll: 0.65, hold: 1 },
          { anchor: "br-drop" },
        ),
      ]),
      person("ned", "m1", 0, 0.6, 180, [
        act(
          "give",
          {
            target: at("rex", "palmRight"),
            part: "trunk",
            way: "toward",
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            lean: 11.25,
            shift: 0.05,
          },
          { sync: { of: "br-grab" } },
        ),
        act("flinch", flinchParams(at("rex", "palmRight"))),
        act(
          "give",
          {
            target: at("rex", "palmRight"),
            part: "head",
            way: "away",
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            yaw: 45,
            roll: 8,
          },
          { sync: { of: "br-slap", event: "ready" } },
        ),
        act(
          "touch",
          {
            approach: 0.3,
            hold: 0.12,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "handBack",
                shape: "relaxed",
                target: site("rex", "cheekRight"),
                miss: {
                  position: { x: 0, y: 0.09, z: 0 },
                  rotation: IDENTITY_ROTATION,
                },
              },
            ],
          },
          { sync: { of: "br-sold", event: "start", align: "ready" } },
        ),
        act(
          "give",
          {
            target: at("rex", "palmRight"),
            part: "trunk",
            way: "away",
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            lean: 11.25,
            shift: 0.05,
          },
          { sync: { of: "br-shove", event: "ready" } },
        ),
        act(
          "crouch",
          {
            depth: { type: "knee", degrees: 100 },
            pitch: 34.7,
            descend: 0.4,
            hold: 0.2,
            ascend: 0.4,
          },
          { sync: { of: "br-swing", align: "lowest", offset: -0.1 } },
        ),
        act(
          "teep",
          kickBlow({ entity: "rex", region: "abdomen", kind: "teep" }),
          { sync: { of: "br-pushed", event: "start", align: "impact" } },
        ),
        act(
          "rearHook",
          handBlow({
            entity: "rex",
            region: "jawLeft",
            kind: "rearHook",
            style: "kickboxing",
          }),
          { sync: { of: "br-drop", event: "start", align: "impact" } },
        ),
        act("step", stepParams("back", 1, 0.3)),
        act("strikeGuard", strikeGuardParams(1, "kickboxing", site("rex", "face"))),
      ]),
    ],
  ),
];
