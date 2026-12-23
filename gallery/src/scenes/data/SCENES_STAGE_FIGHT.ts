import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, at, person, scene }: typeof SceneBuild = SceneBuild;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

const HEAD: IAutoMovieMotionFrameTarget = { type: "link", link: "head" };

/** Region site on another performer, as a live frame target. */
function site(
  entity: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site: region };
}

/** One glove's guard placement and elbow pole relative to the head. */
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

/** Open fighting gloves for either lead. */
const GLOVES: SceneBuildTypes.ActionParams<"strikeGuard">["gloves"] = {
  left: { lead: glove("left", true), rear: glove("right", false) },
  right: { lead: glove("right", true), rear: glove("left", false) },
};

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

/** Standard contact timing for a stage slap or backhand. */
const SLAP_TIMING = { approach: 0.3, hold: 0.12, withdraw: 0.35, delay: 0.15 } as const;

/** Standard contact timing for a poke. */
const POKE_TIMING = { approach: 0.3, hold: 0.25, withdraw: 0.3, delay: 0.15 } as const;

/** Standard contact timing for a shove. */
const SHOVE_TIMING = { approach: 0.3, hold: 0.25, withdraw: 0.35, delay: 0.15 } as const;

/** Standard contact timing for a single-hand grab. */
const GRAB_TIMING = { approach: 0.35, hold: 0.4, withdraw: 0.35 } as const;

/** Head turn away from a passing slap (give defaults: 45 deg yaw, 8 deg roll). */
function slappedReaction(
  target: IAutoMovieMotionTarget,
): SceneBuildTypes.ActionParams<"slapped"> {
  return {
    target,
    rise: 0.12,
    hold: 0.15,
    recover: 0.45,
    yaw: 45,
    roll: 8,
  };
}

/** Trunk give away from or toward a contact (give defaults: 11.25 deg lean, 0.05 m shift). */
function trunkReaction(
  target: IAutoMovieMotionTarget,
): SceneBuildTypes.ActionParams<"leanBack"> {
  return {
    target,
    rise: 0.12,
    hold: 0.15,
    recover: 0.45,
    lean: 11.25,
    shift: 0.05,
  };
}

/** Protective flinch pose (11.25 deg lean, 15 deg neck duck, 0.03 m shift). */
function flinchPose(
  target?: IAutoMovieMotionTarget,
): SceneBuildTypes.ActionParams<"flinch"> {
  return {
    ...(target === undefined ? {} : { target }),
    rise: 0.2,
    recover: 0.4,
    lean: 11.25,
    duck: 15,
    shift: 0.03,
    left: flinchCover("left"),
    right: flinchCover("right"),
  };
}

/** Point withdrawn 8 cm along the poked surface's outward normal. */
function pokeAway(
  entity: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: site(entity, region),
    transform: {
      position: { x: 0, y: 0.08, z: 0 },
      rotation: IDENTITY_ROTATION,
    },
  };
}

/** Two-hand partner grip hold on a pair of regions. */
function twoHandGrip(
  partner: string,
  rightSite: AutoMovieHumanoidRegion,
  leftSite: AutoMovieHumanoidRegion,
  hold: number,
): SceneBuildTypes.ActionParams<"clinch"> {
  const holds: readonly [
    IAutoMovieMotionHumanMeeting.ILinkHold,
    IAutoMovieMotionHumanMeeting.ILinkHold,
  ] = [
    {
      kind: "grip",
      effector: { type: "hand", side: "right", surface: "grip" },
      on: site(partner, rightSite),
    },
    {
      kind: "grip",
      effector: { type: "hand", side: "left", surface: "grip" },
      on: site(partner, leftSite),
    },
  ];
  return {
    partner,
    approach: 0.35,
    hold,
    withdraw: 0.35,
    holds,
  };
}

/** Two-hand plum clinch on the partner's nape. */
function plumClinch(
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
    approach: 0.35,
    hold,
    withdraw: 0.35,
    holds,
  };
}

/** Deliberate stage rear hook miss passing 0.12 m clear of the jaw. */
function missedRearHook(
  entity: string,
  region: AutoMovieHumanoidRegion,
): SceneBuildTypes.ActionParams<"rearHook"> {
  return {
    target: site(entity, region),
    outcome: { type: "miss", clearance: 0.12 },
    speed: 5.5,
    through: { x: 1, y: -0.25, z: 0 },
    windup: { bend: { type: "forearmLevel" } },
    bend: { type: "forearmLevel" },
    gloves: GLOVES,
    preparation: 0.08,
    delivery: 0.23,
    followSeconds: 0.04,
    follow: 0.04,
    recovery: 0.35,
    body: { type: "entered", props: {} },
    // The actors square up level, so the stance itself names no lead.
    lead: "left",
    telegraph: 0.6,
  };
}

/** The combat scenes of the lexicon's stage-fight family: slaps that miss on purpose, a poke and a lean away, a choke, a hold and a hair pull. */
export const SCENES_STAGE_FIGHT: readonly IScene[] = [
  scene(
    {
      id: "stage-slap",
      title: "Stage slap",
      summary:
        "Two actors rehearse a slap fight, each slap, poke and miss sold on its beat.",
      setting: "combat",
      roles: { vic: "actor", wyn: "actor" },
      needs: [],
      view: "side",
    },
    "stage-slap",
    [
      person("vic", "m1", 0, 0, 0, [
        act(
          "stageSlap",
          { ...SLAP_TIMING, hand: "right", target: site("wyn", "cheekLeft") },
          { anchor: "ss-slap" },
        ),
        act(
          "backhand",
          { ...SLAP_TIMING, hand: "right", target: site("wyn", "cheekRight") },
          { anchor: "ss-back" },
        ),
        act("shrug", SCENE_GESTURES.shrug),
        act(
          "slapped",
          slappedReaction(at("wyn", "palmRight")),
          { anchor: "ss-sold" },
        ),
        act(
          "poke",
          {
            ...POKE_TIMING,
            hand: "right",
            target: site("wyn", "chestLeft"),
            away: pokeAway("wyn", "chestLeft"),
            count: 1,
          },
          { anchor: "ss-poke" },
        ),
        act(
          "leanBack",
          trunkReaction(at("wyn", "handBackRight")),
          { anchor: "ss-lean" },
        ),
        act(
          "stageSlap",
          { ...SLAP_TIMING, hand: "right", target: site("wyn", "cheekLeft") },
          { anchor: "ss-slap2" },
        ),
        act(
          "backhand",
          { ...SLAP_TIMING, hand: "right", target: site("wyn", "cheekRight") },
          { anchor: "ss-back2" },
        ),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
      ]),
      person("wyn", "f1", 0, 0.6, 180, [
        act(
          "slapped",
          slappedReaction(at("vic", "palmRight")),
          { sync: { of: "ss-slap" } },
        ),
        act(
          "slapped",
          slappedReaction(at("vic", "handBackRight")),
          { sync: { of: "ss-back" } },
        ),
        act(
          "stageSlap",
          { ...SLAP_TIMING, hand: "right", target: site("vic", "cheekLeft") },
          { sync: { of: "ss-sold", event: "start", align: "ready" } },
        ),
        act(
          "leanBack",
          trunkReaction(at("vic", "indexTipRight")),
          { sync: { of: "ss-poke" } },
        ),
        act(
          "rearHook",
          missedRearHook("vic", "jawLeft"),
          { sync: { of: "ss-lean", event: "stroke", align: "impact" } },
        ),
        act(
          "slapped",
          slappedReaction(at("vic", "palmRight")),
          { sync: { of: "ss-slap2" } },
        ),
        act(
          "slapped",
          slappedReaction(at("vic", "handBackRight")),
          { sync: { of: "ss-back2" } },
        ),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
      ]),
    ],
  ),
  scene(
    {
      id: "chokehold",
      title: "Chokehold",
      summary:
        "An attacker grabs and chokes a victim, who breaks the hold, shoves him off and slaps back.",
      setting: "combat",
      roles: { xia: "attacker", yan: "victim" },
      needs: [],
      view: "side",
    },
    "chokehold",
    [
      person("xia", "m2", 0, 0, 0, [
        act(
          "poke",
          {
            ...POKE_TIMING,
            hand: "right",
            target: site("yan", "chestLeft"),
            away: pokeAway("yan", "chestLeft"),
            count: 1,
          },
          { anchor: "ch-poke" },
        ),
        act(
          "grab",
          { ...GRAB_TIMING, side: "right", target: site("yan", "upperArmLeft") },
          { anchor: "ch-grab" },
        ),
        act(
          "clinch",
          twoHandGrip("yan", "neckLeft", "neckRight", 1.2),
          { anchor: "choke" },
        ),
        act("stand", { hold: 1.4 }),
        act(
          "leanBack",
          trunkReaction(at("yan", "palmRight")),
          { anchor: "ch-off" },
        ),
        act("fistPump", SCENE_GESTURES.shakenFist),
        act(
          "leanBack",
          trunkReaction(at("yan", "palmRight")),
          { anchor: "ch-lean" },
        ),
      ]),
      person("yan", "m1", 0, 0.5, 180, [
        act(
          "leanBack",
          trunkReaction(at("xia", "indexTipRight")),
          { sync: { of: "ch-poke" } },
        ),
        act(
          "grabbed",
          trunkReaction(at("xia", "palmRight")),
          { sync: { of: "ch-grab" } },
        ),
        act("stopPalm", SCENE_GESTURES.stopPalm),
        act(
          "clinch",
          twoHandGrip("xia", "forearmLeft", "forearmRight", 0.8),
          { sync: { of: "choke", event: "ready" } },
        ),
        act(
          "shove",
          { ...SHOVE_TIMING, hand: "right", target: site("xia", "chestLeft") },
          { sync: { of: "ch-off", event: "start", align: "ready" } },
        ),
        act(
          "stageSlap",
          { ...SLAP_TIMING, hand: "right", target: site("xia", "cheekLeft") },
          { sync: { of: "ch-lean", event: "stroke", align: "ready" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "scuffle",
      title: "Scuffle",
      summary:
        "An attacker clinches a victim and pulls his hair until the victim shoves him off.",
      setting: "combat",
      roles: { zak: "attacker", abe: "victim" },
      needs: [],
      view: "side",
    },
    "scuffle",
    [
      person("zak", "m2", 0, 0, 0, [
        act(
          "grab",
          { ...GRAB_TIMING, side: "right", target: site("abe", "upperArmLeft") },
          { anchor: "sc-grab" },
        ),
        act("clinch", plumClinch("abe", 1.5), { anchor: "sc-tie" }),
        act(
          "hairPull",
          {
            approach: 0.35,
            hold: 0.6,
            withdraw: 0.35,
            side: "right",
            target: site("abe", "crown"),
            pull: {
              type: "goal",
              start: "ready",
              end: "relax",
              goal: {
                effector: { type: "hand", side: "right", surface: "grip" },
                target: {
                  type: "proportional",
                  of: site("abe", "crown"),
                  axes: "heading",
                  z: { metres: -0.06 },
                },
                align: "contact",
                track: "live",
              },
            },
          },
          { anchor: "pull" },
        ),
        act(
          "leanBack",
          trunkReaction(at("abe", "palmRight")),
          { anchor: "sc-off" },
        ),
        act("fistPump", SCENE_GESTURES.shakenFist),
        act(
          "leanBack",
          trunkReaction(at("abe", "palmRight")),
          { anchor: "sc-lean" },
        ),
        act("shrug", SCENE_GESTURES.shrug),
      ]),
      person("abe", "m1", 0, 0.6, 180, [
        act(
          "grabbed",
          trunkReaction(at("zak", "palmRight")),
          { sync: { of: "sc-grab" } },
        ),
        act("flinch", flinchPose()),
        act(
          "clinch",
          twoHandGrip("zak", "forearmLeft", "forearmRight", 0.8),
          { sync: { of: "sc-tie", event: "ready" } },
        ),
        act(
          "grabbed",
          trunkReaction(at("zak", "palmRight")),
          { sync: { of: "pull" } },
        ),
        act(
          "shove",
          { ...SHOVE_TIMING, hand: "right", target: site("zak", "chestLeft") },
          { sync: { of: "sc-off", event: "start", align: "ready" } },
        ),
        act(
          "stageSlap",
          { ...SLAP_TIMING, hand: "right", target: site("zak", "cheekLeft") },
          { sync: { of: "sc-lean", event: "stroke", align: "ready" } },
        ),
      ]),
    ],
  ),
];
