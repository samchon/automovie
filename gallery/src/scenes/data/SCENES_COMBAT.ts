import { AutoMovieMotionHumanBend } from "@automovie/motions";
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
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { SceneTakes } from "./SceneTakes";

const { at }: typeof SceneBuild = SceneBuild;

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

/** Open kickboxing glove placement and elbow pole relative to the head. */
function glove(
  side: AutoMovieHumanSide,
  leads: boolean,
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
    fist: {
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

const GLOVES: SceneBuildTypes.ActionParams<"strikeGuard">["gloves"] = {
  left: { lead: glove("left", true), rear: glove("right", false) },
  right: { lead: glove("right", true), rear: glove("left", false) },
};

/** Stance foot placements facing an opponent's site (IBA 1.15 shoulder widths, 15/45 deg toes, 28 deg turn). */
function stanceFoot(
  lead: AutoMovieHumanSide,
  side: AutoMovieHumanSide,
  facing: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  const leads: boolean = side === lead;
  const toe: number = leads ? 15 : 45;
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "stance",
    toward: facing,
    x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    z: { shares: { shoulderHalfWidth: leads ? 1.15 : -1.15 } },
    yaw: lead === "left" ? -toe : toe,
  };
}

/** Kickboxing guard set over 0.6 s and held for the remainder of `duration`. */
function strikeGuardParams(
  duration: number,
  facing: IAutoMovieMotionFrameTarget,
): SceneBuildTypes.ActionParams<"strikeGuard"> {
  const rearSeconds: number = 0.3;
  const leadSeconds: number = 0.3;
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
    gloves: GLOVES,
    rearSeconds,
    leadSeconds,
    hold,
  };
}

/** Fighting-stance steps (0.22 m per step) keeping both gloves up. */
function stepParams(
  direction: "forward" | "back" | "left" | "right",
  steps: number,
  length: number = 0.22,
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
    gloves: GLOVES,
  };
}

/** Straight, hook or uppercut punch in sparring (Cheraghi 2014 / Piorkowski 2011). */
function punchParams(
  technique: IAutoMovieMotionHumanPunch.Technique,
  hand: "lead" | "rear",
  entity: string,
  region: AutoMovieHumanoidRegion,
  feint?: number,
): SceneBuildTypes.ActionParams<"punch"> {
  const bend: IAutoMovieMotionHumanReach.IElbow =
    technique === "hook"
      ? { type: "forearmLevel" }
      : technique === "uppercut"
        ? AutoMovieMotionHumanBend.arm(hand === "lead" ? "left" : "right", "hips", 0, 0)
        : { type: "strain" };
  const through =
    technique === "hook"
      ? { x: hand === "lead" ? -1 : 1, y: -0.25, z: 0 }
      : technique === "uppercut"
        ? { x: 0, y: -0.4, z: 0.9 }
        : { x: 0, y: -1, z: 0 };
  return {
    technique,
    hand,
    target: site(entity, region),
    outcome:
      feint === undefined ? { type: "stop" } : { type: "feint", share: feint },
    speed: 5.5,
    through,
    windup: { bend },
    bend,
    gloves: GLOVES,
    preparation: 0.06,
    delivery: 0.25,
    followSeconds: feint === undefined ? 0.04 : 0,
    follow: feint === undefined ? 0.04 : 0,
    recovery: 0.35,
    body: { type: "entered", props: {} },
    tracking: "corrected",
    ...(feint === undefined ? { recourse: ["step"] } : {}),
    telegraph: technique === "straight" && hand === "lead" ? 0.4 : 0.6,
  };
}

/** Round or push kick in sparring (Gavagan & Sayers 2017). */
function kickParams(
  technique: "round" | "push",
  leg: "lead" | "rear",
  entity: string,
  region: AutoMovieHumanoidRegion,
): SceneBuildTypes.ActionParams<"kick"> {
  const round: boolean = technique === "round";
  const side: AutoMovieHumanSide = leg === "lead" ? "left" : "right";
  const knee: IAutoMovieMotionFrameTarget = placeByHip(side, { thigh: 1 });
  return {
    technique,
    leg,
    target: site(entity, region),
    outcome: { type: "stop" },
    speed: round ? 10 : 8,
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
    telegraph: round ? 1 : 0.8,
  };
}

/** Rear knee strike in sparring. */
function kneeParams(
  entity: string,
  region: AutoMovieHumanoidRegion,
): SceneBuildTypes.ActionParams<"knee"> {
  return {
    leg: "rear",
    target: site(entity, region),
    outcome: { type: "stop" },
    speed: 5.5,
    through: { x: 0, y: -1, z: 0 },
    windup: {
      target: placeByHip("right", { thigh: 0.7 }, { shank: -0.5 }),
    },
    preparation: 0.13,
    delivery: 0.09,
    followSeconds: 0.04,
    follow: 0.04,
    recovery: 0.65,
    body: { type: "entered", props: {} },
    recourse: ["step"],
    telegraph: 0.8,
  };
}

/** Two-hand plum clinch on a partner's nape. */
function clinchParams(
  partner: string,
  hold: number,
): SceneBuildTypes.ActionParams<"clinch"> {
  const holds: readonly [
    IAutoMovieMotionHumanMeeting.ILinkHold,
    IAutoMovieMotionHumanMeeting.ILinkHold,
  ] = [
    {
      kind: "bear",
      effector: { type: "hand", side: "left", surface: "palm" },
      on: site(partner, "nape"),
    },
    {
      kind: "bear",
      effector: { type: "hand", side: "right", surface: "palm" },
      on: site(partner, "nape"),
    },
  ];
  return {
    partner,
    approach: 0.3,
    hold,
    withdraw: 0.3,
    holds,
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

/** Sparring defence against a placed strike on its reaction clock. */
function defendParams(
  kind: IAutoMovieMotionHumanDefend.Kind,
  performer: string,
  action: string,
  region: AutoMovieHumanoidRegion,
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
    movement: 0.24,
    hold: 0.15,
    recovery: 0.35,
    response,
  };
}

const SPARRING: SceneBuild.Composition = {
  version: 3,
  seed: "sparring",
  performers: [
    {
      subject: "red",
      body: "m1",
      x: 0,
      z: 0,
      yaw: 0,
      proficiency: "trained",
      actions: [
        {
          name: "strikeGuard",
          params: strikeGuardParams(0.8, site("blue", "face")),
        },
        { name: "step", params: stepParams("forward", 1) },
        {
          name: "punch",
          params: punchParams("straight", "lead", "blue", "face"),
          anchor: "jab",
        },
        {
          name: "punch",
          params: punchParams("straight", "rear", "blue", "chin"),
          anchor: "cross",
        },
        {
          name: "kick",
          params: kickParams("round", "rear", "blue", "ribsLeft"),
          anchor: "body",
        },
        {
          name: "strikeGuard",
          params: strikeGuardParams(1.4, site("blue", "face")),
          anchor: "shell",
        },
        { name: "step", params: stepParams("left", 1) },
        {
          name: "punch",
          params: punchParams("straight", "lead", "blue", "face", 0.5),
        },
        {
          name: "kick",
          params: kickParams("round", "rear", "blue", "thighOuterLeft"),
          anchor: "low",
        },
        {
          name: "punch",
          params: punchParams("hook", "lead", "blue", "jawRight"),
          anchor: "hook",
        },
        {
          name: "punch",
          params: punchParams("uppercut", "rear", "blue", "chin"),
          anchor: "upper",
        },
        { name: "clinch", params: clinchParams("blue", 0.3) },
        {
          name: "knee",
          params: kneeParams("blue", "abdomen"),
          anchor: "knee",
        },
        {
          name: "strikeGuard",
          params: strikeGuardParams(1, site("blue", "face")),
        },
        {
          name: "leanBack",
          params: {
            target: at("blue", "soleRight"),
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            lean: 11.25,
            shift: 0.05,
          },
          anchor: "teeped",
        },
        { name: "step", params: stepParams("back", 1) },
        { name: "step", params: stepParams("right", 2) },
        {
          name: "strikeGuard",
          params: strikeGuardParams(1, site("blue", "face")),
        },
      ],
    },
    // Blue stands a jab's range and one guard step-in ahead of red, so red's
    // one advance brings blue's face into the jab: the striking captures'
    // range is 1.3 of the bare arm (`strikingScenarios.JAB_RANGE`, 0.78 m for
    // red's 0.597 m arm), and a step-in covers half a trained stance's 1.1 to
    // 1.2 shoulder widths (`step.stanceShare`, `HUMAN_GUARD_RANGES`), about
    // 0.22 m.
    {
      subject: "blue",
      body: "m2",
      x: 0,
      z: 1,
      yaw: 180,
      proficiency: "trained",
      actions: [
        {
          name: "strikeGuard",
          params: strikeGuardParams(1.2, site("red", "face")),
        },
        // A defence that follows Blue's own defence opens as its strike is
        // launched, so the combination is met in time rather than late.
        { name: "defend", params: defendParams("parry", "red", "jab", "face") },
        {
          name: "defend",
          params: defendParams("slip", "red", "cross", "chin"),
          sync: { of: "cross", event: "launch" },
        },
        {
          name: "defend",
          params: defendParams("elbowBlock", "red", "body", "ribsLeft"),
          sync: { of: "body", event: "launch" },
        },
        {
          name: "punch",
          params: punchParams("straight", "rear", "red", "face"),
          sync: { of: "shell", event: "set", offset: 0.2, align: "impact" },
        },
        {
          name: "punch",
          params: punchParams("hook", "lead", "red", "jawRight"),
          sync: { of: "shell", event: "set", offset: 0.75, align: "impact" },
        },
        { name: "step", params: stepParams("right", 1) },
        {
          name: "defend",
          params: defendParams("check", "red", "low", "thighOuterLeft"),
        },
        {
          name: "defend",
          params: defendParams("roll", "red", "hook", "jawRight"),
          sync: { of: "hook", event: "launch" },
        },
        {
          name: "defend",
          params: defendParams("cover", "red", "upper", "chin"),
          sync: { of: "upper", event: "launch" },
        },
        {
          name: "defend",
          params: defendParams("check", "red", "knee", "abdomen"),
          sync: { of: "knee", event: "launch" },
        },
        { name: "step", params: stepParams("back", 1) },
        {
          name: "kick",
          params: kickParams("push", "lead", "red", "abdomen"),
          sync: { of: "teeped", event: "start", align: "impact" },
        },
        { name: "step", params: stepParams("left", 2) },
        {
          name: "strikeGuard",
          params: strikeGuardParams(1, site("red", "face")),
        },
      ],
    },
  ],
  mutuals: [],
};

/** Horse stance foot mark: two shoulder widths out to the left. */
const HORSE_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "soleLeft" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: 2 } },
};

/** Bow stance foot mark: 0.35 of stature forward with the left foot. */
const TAI_CHI_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "soleLeft" },
  axes: "heading",
  z: { shares: { stature: 0.35 } },
};

const DOJO: SceneBuild.Composition = {
  version: 3,
  seed: "dojo",
  performers: [
    {
      subject: "sensei",
      body: "m2",
      x: 0,
      z: 2.2,
      yaw: 180,
      proficiency: "elite",
      actions: lesson(),
    },
    {
      subject: "student",
      body: "f1",
      x: -0.9,
      z: 0,
      yaw: 0,
      proficiency: "amateur",
      actions: lesson(),
    },
    {
      subject: "beginner",
      body: "m1",
      x: 0.9,
      z: 0,
      yaw: 0,
      proficiency: "novice",
      actions: lesson(),
    },
  ],
  mutuals: [],
};

/**
 * One class as the teacher and each student run it together: the bow in,
 * the horse stance, three straight punches, the tai chi push and the bow
 * out. The push runs at 2.1 times its natural rate, which keeps it slow
 * (about six seconds) and lets the class end with the bow.
 */
function lesson(): SceneBuild.Action[] {
  const horseReady = {
    posture: {
      trunk: { pitch: 6 },
      both: { hip: 35, knee: 55, ankle: 20, shoulder: -15, elbow: 95 },
    },
  };
  return [
    { name: "gesture", params: galleryGestureStroke({ kind: "bow" }) },
    {
      name: "martialArt",
      params: {
        kind: "horseStance",
        lead: "left",
        target: HORSE_TARGET,
        lift: 0.03,
        shift: 0.25,
        enter: 0.35,
        exit: 0.35,
        settle: 0.25,
        hold: 1,
        hands: "fist",
        ready: horseReady,
      },
    },
    {
      name: "martialArt",
      params: {
        kind: "chokuZuki",
        lead: "left",
        target: HORSE_TARGET,
        lift: 0.03,
        shift: 0.25,
        enter: 0.35,
        exit: 0.35,
        settle: 0.25,
        count: 3,
        extend: 0.18,
        pause: 0.2,
        ready: horseReady,
        right: {
          posture: {
            trunk: { pitch: 6, yaw: 10 },
            both: { hip: 35, knee: 55, ankle: 20 },
            right: { shoulder: 88, elbow: 12 },
            left: { shoulder: -15, elbow: 95 },
          },
        },
        left: {
          posture: {
            trunk: { pitch: 6, yaw: -10 },
            both: { hip: 35, knee: 55, ankle: 20 },
            left: { shoulder: 88, elbow: 12 },
            right: { shoulder: -15, elbow: 95 },
          },
        },
      },
    },
    {
      name: "martialArt",
      params: {
        kind: "taiChiPush",
        lead: "left",
        target: TAI_CHI_TARGET,
        lift: 0.03,
        shift: 1.5,
        enter: 1.8,
        exit: 1.8,
        settle: 1.5,
        push: 3,
        draw: 3,
        manner: { pace: 2.1 },
        ready: {
          posture: {
            trunk: { pitch: 4 },
            left: { hip: 20, knee: 28, ankle: 12 },
            right: { hip: 28, knee: 38, ankle: 15 },
            both: { shoulder: 32, elbow: 85 },
          },
        },
        extended: {
          posture: {
            trunk: { pitch: 8 },
            left: { hip: 34, knee: 46, ankle: 18 },
            right: { hip: 12, knee: 16, ankle: 8 },
            both: { shoulder: 82, elbow: 18 },
          },
        },
      },
    },
    { name: "gesture", params: galleryGestureStroke({ kind: "bow" }) },
  ];
}

/** The combat scenes master's vocabulary plays. */
export const SCENES_COMBAT: readonly IScene[] = [
  {
    id: "sparring",
    title: "Sparring",
    summary:
      "Two kickboxers trade punches and kicks with parries, checks and counters, then circle off.",
    setting: "combat",
    cast: [
      { subject: "red", role: "kickboxer" },
      { subject: "blue", role: "kickboxer" },
    ],
    composition: SPARRING,
    takes: SceneTakes.of(SPARRING),
    camera: { view: "side" },
    needs: [],
    featured: 2,
  },
  {
    id: "dojo",
    title: "Dojo",
    summary:
      "A teacher and two students bow in, hold a horse stance, punch, push and bow out.",
    setting: "combat",
    cast: [
      { subject: "sensei", role: "teacher" },
      { subject: "student", role: "student" },
      { subject: "beginner", role: "beginner" },
    ],
    composition: DOJO,
    takes: SceneTakes.of(DOJO, "elite"),
    camera: { view: "three-quarter" },
    needs: [],
  },
];
