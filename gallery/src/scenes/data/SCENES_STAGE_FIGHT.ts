import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { SceneFight } from "./SceneFight";

const { act, at, person, scene }: typeof SceneBuild = SceneBuild;
const { MISS, ORTHODOX, clinch, hit, site }: typeof SceneFight = SceneFight;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** Standard contact timing for a stage slap or backhand. */
const SLAP_TIMING = { approach: 0.3, hold: 0.12, withdraw: 0.35, delay: 0.15 } as const;

/** Standard contact timing for a poke. */
const POKE_TIMING = { approach: 0.3, hold: 0.25, withdraw: 0.3, delay: 0.15 } as const;

/** Standard contact timing for a shove. */
const SHOVE_TIMING = { approach: 0.3, hold: 0.25, withdraw: 0.35, delay: 0.15 } as const;

/** Standard contact timing for a single-hand grab. */
const GRAB_TIMING = { approach: 0.35, hold: 0.4, withdraw: 0.35 } as const;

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
          { ...SCENE_GESTURES.headGives, target: at("wyn", "palmRight") },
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
          { ...SCENE_GESTURES.trunkGives, target: at("wyn", "handBackRight") },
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
          { ...SCENE_GESTURES.headGives, target: at("vic", "palmRight") },
          { sync: { of: "ss-slap" } },
        ),
        act(
          "slapped",
          { ...SCENE_GESTURES.headGives, target: at("vic", "handBackRight") },
          { sync: { of: "ss-back" } },
        ),
        act(
          "stageSlap",
          { ...SLAP_TIMING, hand: "right", target: site("vic", "cheekLeft") },
          { sync: { of: "ss-sold", event: "start", align: "ready" } },
        ),
        act(
          "leanBack",
          { ...SCENE_GESTURES.trunkGives, target: at("vic", "indexTipRight") },
          { sync: { of: "ss-poke" } },
        ),
        act(
          "rearHook",
          { ...ORTHODOX, ...hit("vic", "jawLeft", MISS) },
          { sync: { of: "ss-lean", event: "stroke", align: "impact" } },
        ),
        act(
          "slapped",
          { ...SCENE_GESTURES.headGives, target: at("vic", "palmRight") },
          { sync: { of: "ss-slap2" } },
        ),
        act(
          "slapped",
          { ...SCENE_GESTURES.headGives, target: at("vic", "handBackRight") },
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
          { ...SCENE_GESTURES.trunkGives, target: at("yan", "palmRight") },
          { anchor: "ch-off" },
        ),
        act("fistPump", SCENE_GESTURES.shakenFist),
        act(
          "leanBack",
          { ...SCENE_GESTURES.trunkGives, target: at("yan", "palmRight") },
          { anchor: "ch-lean" },
        ),
      ]),
      person("yan", "m1", 0, 0.5, 180, [
        act(
          "leanBack",
          { ...SCENE_GESTURES.trunkGives, target: at("xia", "indexTipRight") },
          { sync: { of: "ch-poke" } },
        ),
        act(
          "grabbed",
          { ...SCENE_GESTURES.trunkGives, target: at("xia", "palmRight") },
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
        act("clinch", clinch("abe", 1.5), { anchor: "sc-tie" }),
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
          { ...SCENE_GESTURES.trunkGives, target: at("abe", "palmRight") },
          { anchor: "sc-off" },
        ),
        act("fistPump", SCENE_GESTURES.shakenFist),
        act(
          "leanBack",
          { ...SCENE_GESTURES.trunkGives, target: at("abe", "palmRight") },
          { anchor: "sc-lean" },
        ),
        act("shrug", SCENE_GESTURES.shrug),
      ]),
      person("abe", "m1", 0, 0.6, 180, [
        act(
          "grabbed",
          { ...SCENE_GESTURES.trunkGives, target: at("zak", "palmRight") },
          { sync: { of: "sc-grab" } },
        ),
        act("flinch", SCENE_GESTURES.cover),
        act(
          "clinch",
          twoHandGrip("zak", "forearmLeft", "forearmRight", 0.8),
          { sync: { of: "sc-tie", event: "ready" } },
        ),
        act(
          "grabbed",
          { ...SCENE_GESTURES.trunkGives, target: at("zak", "palmRight") },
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
