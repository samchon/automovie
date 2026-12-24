
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SceneTakes } from "./SceneTakes";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { SceneFight } from "./SceneFight";

const { act, at, person, site }: typeof SceneBuild = SceneBuild;
const { against, answer, clinch, hit }: typeof SceneFight = SceneFight;

const SPARRING: SceneBuild.Composition = {
  version: 3,
  seed: "sparring",
  performers: [
    person("red", "m1", 0, 0, 0, [
      act("fightingGuard", { facing: site("blue", "face"), hold: 0.2 }),
      act("fightingStep", { direction: "forward" }),
      act("punch", { technique: "straight", hand: "lead", ...hit("blue", "face") }, { anchor: "jab" }),
      act("punch", { technique: "straight", hand: "rear", ...hit("blue", "chin") }, { anchor: "cross" }),
      act("kick", { technique: "round", leg: "rear", ...hit("blue", "ribsLeft") }, { anchor: "body" }),
      act("fightingGuard", { facing: site("blue", "face"), hold: 0.8 }, { anchor: "shell" }),
      act("fightingStep", { direction: "left" }),
      act("punch", { technique: "straight", hand: "lead", ...hit("blue", "face", { type: "feint", share: 0.5 }) }),
      act("kick", { technique: "round", leg: "rear", ...hit("blue", "thighOuterLeft") }, { anchor: "low" }),
      act("punch", { technique: "hook", hand: "lead", ...hit("blue", "jawRight") }, { anchor: "hook" }),
      act("punch", { technique: "uppercut", hand: "rear", ...hit("blue", "chin") }, { anchor: "upper" }),
      act("clinch", clinch("blue", 0.3)),
      act("knee", { leg: "rear", ...hit("blue", "abdomen") }, { anchor: "knee" }),
      act("fightingGuard", { facing: site("blue", "face"), hold: 0.4 }),
      act("leanBack", { ...SCENE_GESTURES.trunkGives, target: at("blue", "soleRight") }, { anchor: "teeped" }),
      act("fightingStep", { direction: "back" }),
      act("fightingStep", { direction: "right", steps: 2 }),
      act("fightingGuard", { facing: site("blue", "face"), hold: 0.4 }),
    ], "trained"),
    // Blue stands a jab's range and one step-in ahead of red, so red's one
    // advance brings blue's face into the jab: the striking captures' range is
    // 1.3 of the bare arm (`strikingScenarios.JAB_RANGE`, 0.78 m for red's
    // 0.597 m arm), and a step of the stance is about 0.22 m.
    person("blue", "m2", 0, 1, 180, [
      act("fightingGuard", { facing: site("red", "face"), hold: 0.6 }),
      act("defend", against("parry", "red", "jab", "face")),
      answer("slip", "red", "cross", "chin"),
      answer("elbowBlock", "red", "body", "ribsLeft"),
      act("punch", { technique: "straight", hand: "rear", ...hit("red", "face") },
        { sync: { of: "shell", event: "set", offset: 0.2, align: "impact" } }),
      act("punch", { technique: "hook", hand: "lead", ...hit("red", "jawRight") },
        { sync: { of: "shell", event: "set", offset: 0.75, align: "impact" } }),
      act("fightingStep", { direction: "right" }),
      act("defend", against("check", "red", "low", "thighOuterLeft")),
      answer("roll", "red", "hook", "jawRight"),
      answer("cover", "red", "upper", "chin"),
      answer("check", "red", "knee", "abdomen"),
      act("fightingStep", { direction: "back" }),
      act("kick", { technique: "push", leg: "lead", ...hit("red", "abdomen") },
        { sync: { of: "teeped", event: "start", align: "impact" } }),
      act("fightingStep", { direction: "left", steps: 2 }),
      act("fightingGuard", { facing: site("red", "face"), hold: 0.4 }),
    ], "trained"),
  ],
  mutuals: [],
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
  return [
    act("bow", SCENE_GESTURES.bow),
    act("martialArt", { kind: "horseStance", hold: 1 }),
    act("martialArt", { kind: "chokuZuki", count: 3 }),
    act("martialArt", { kind: "taiChiPush", manner: { pace: 2.1 } }),
    act("bow", SCENE_GESTURES.bow),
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
