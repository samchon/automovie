import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, person, scene }: typeof SceneBuild = SceneBuild;

/** The combat scenes of stage fighting: slaps that miss on purpose, a poke and a lean away, a choke, a hold and a hair pull. */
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
          "touch",
          { target: at("wyn", "cheekLeft"), kind: "tap", hand: "right", clear: 0.5 },
          { anchor: "ss-slap" },
        ),
        act(
          "touch",
          {
            target: at("wyn", "cheekRight"),
            kind: "tap",
            hand: "right",
            effector: "handBack",
            clear: 0.5,
          },
          { anchor: "ss-back" },
        ),
        act("dontKnow"),
        act("give", { target: at("wyn", "palmRight") }, { anchor: "ss-sold" }),
        act(
          "touch",
          { target: at("wyn", "chestLeft"), kind: "tap", count: 1 },
          { anchor: "ss-poke" },
        ),
        act(
          "flinch",
          { target: at("wyn", "handBackRight") },
          { anchor: "ss-lean" },
        ),
        act(
          "touch",
          { target: at("wyn", "cheekLeft"), kind: "tap", hand: "right", clear: 0.5 },
          { anchor: "ss-slap2" },
        ),
        act(
          "touch",
          {
            target: at("wyn", "cheekRight"),
            kind: "tap",
            hand: "right",
            effector: "handBack",
            clear: 0.5,
          },
          { anchor: "ss-back2" },
        ),
        act("thumbsUp"),
      ]),
      person("wyn", "f1", 0, 0.6, 180, [
        act(
          "give",
          { target: at("vic", "palmRight") },
          { sync: { of: "ss-slap", event: "strokeStart" } },
        ),
        act(
          "give",
          { target: at("vic", "handBackRight") },
          { sync: { of: "ss-back", event: "strokeStart" } },
        ),
        act(
          "touch",
          { target: at("vic", "cheekLeft"), kind: "tap", hand: "right", clear: 0.5 },
          { sync: { of: "ss-sold", event: "start", align: "strokeStart" } },
        ),
        act(
          "give",
          { target: at("vic", "indexTipRight"), part: "trunk", intensity: 0.5 },
          { sync: { of: "ss-poke" } },
        ),
        act(
          "rearHook",
          { at: at("vic", "jawLeft"), accuracy: "miss" },
          { sync: { of: "ss-lean", event: "stroke", align: "impact" } },
        ),
        act(
          "give",
          { target: at("vic", "palmRight") },
          { sync: { of: "ss-slap2", event: "strokeStart" } },
        ),
        act(
          "give",
          { target: at("vic", "handBackRight") },
          { sync: { of: "ss-back2", event: "strokeStart" } },
        ),
        act("thumbsUp"),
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
          "touch",
          { target: at("yan", "chestLeft"), kind: "tap", count: 1 },
          { anchor: "ch-poke" },
        ),
        act(
          "touch",
          { target: at("yan", "upperArmRight"), kind: "hold", hold: 0.4 },
          { anchor: "ch-grab" },
        ),
        act(
          "touch",
          {
            target: at("yan", "neckLeft"),
            other: at("yan", "neckRight"),
            kind: "squeeze",
            hold: 1.4,
          },
          { anchor: "choke", sync: { of: "ch-halt", event: "end" } },
        ),
        act(
          "give",
          { target: at("yan", "palmRight"), part: "trunk" },
          { anchor: "ch-off" },
        ),
        act("shakeFist"),
        act(
          "flinch",
          { target: at("yan", "palmRight") },
          { anchor: "ch-lean" },
        ),
      ]),
      person("yan", "m1", 0, 0.5, 180, [
        act(
          "give",
          { target: at("xia", "indexTipRight"), part: "trunk", intensity: 0.5 },
          { sync: { of: "ch-poke" } },
        ),
        act(
          "give",
          { target: at("xia", "palmRight"), part: "trunk", way: "toward" },
          { sync: { of: "ch-grab" } },
        ),
        act("halt", {}, { anchor: "ch-halt" }),
        act(
          "touch",
          {
            target: at("xia", "forearmLeft"),
            other: at("xia", "forearmRight"),
            kind: "hold",
            hold: 0.8,
          },
          { sync: { of: "choke", event: "strokeStart" } },
        ),
        act(
          "touch",
          {
            target: at("xia", "chestLeft"),
            other: at("xia", "chestRight"),
            kind: "press",
            arms: "straight",
          },
          { sync: { of: "ch-off", event: "start", align: "strokeStart" } },
        ),
        act(
          "touch",
          { target: at("xia", "cheekLeft"), kind: "tap", hand: "right", clear: 0.5 },
          { sync: { of: "ch-lean", event: "stroke", align: "strokeStart" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "scuffle",
      title: "Scuffle",
      summary:
        "An attacker ties up a victim by the neck and pulls his hair until the victim shoves him off.",
      setting: "combat",
      roles: { zak: "attacker", abe: "victim" },
      needs: [],
      view: "side",
    },
    "scuffle",
    [
      person("zak", "m2", 0, 0, 0, [
        act(
          "touch",
          { target: at("abe", "upperArmRight"), kind: "hold", hold: 0.4 },
          { anchor: "sc-grab" },
        ),
        act(
          "touch",
          { target: at("abe", "neckRight"), kind: "hold", hold: 1.5 },
          { anchor: "sc-tie" },
        ),
        act(
          "touch",
          { target: at("abe", "crown"), kind: "squeeze", hold: 0.5 },
          { anchor: "pull" },
        ),
        act(
          "give",
          { target: at("abe", "palmRight"), part: "trunk" },
          { anchor: "sc-off" },
        ),
        act("shakeFist"),
        act(
          "flinch",
          { target: at("abe", "palmRight") },
          { anchor: "sc-lean" },
        ),
        act("dontKnow"),
      ]),
      person("abe", "m1", 0, 0.56, 180, [
        act(
          "give",
          { target: at("zak", "palmRight"), part: "trunk", way: "toward" },
          { sync: { of: "sc-grab" } },
        ),
        act("flinch", { intensity: 0.4 }),
        act(
          "touch",
          {
            target: at("zak", "forearmLeft"),
            other: at("zak", "forearmRight"),
            kind: "hold",
            hold: 1,
          },
          { sync: { of: "sc-tie" } },
        ),
        act(
          "give",
          { target: at("zak", "palmRight"), way: "toward" },
          { sync: { of: "pull" } },
        ),
        act(
          "touch",
          {
            target: at("zak", "chestLeft"),
            other: at("zak", "chestRight"),
            kind: "press",
            arms: "straight",
          },
          { sync: { of: "sc-off", event: "start", align: "strokeStart" } },
        ),
        act(
          "touch",
          { target: at("zak", "cheekLeft"), kind: "tap", hand: "right", clear: 0.5 },
          { sync: { of: "sc-lean", event: "stroke", align: "strokeStart" } },
        ),
      ]),
    ],
  ),
];
