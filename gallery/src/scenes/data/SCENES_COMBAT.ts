import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** The combat scenes master's vocabulary plays. */
export const SCENES_COMBAT: readonly IScene[] = [
  StageBuild.scene(
    {
      id: "sparring",
      title: "Sparring",
      summary: "Two kickboxers trade punches and kicks with parries, checks and counters, then circle off.",
      setting: "combat",
      roles: { red: "kickboxer" },
      view: "side",
      featured: 2,
    },
    StageBuild.shows("red", "m-average", {}, [
      "strike-guard", "strike-row-jab", "strike-defend-parry", "strike-defend-slip", "strike-row-cross", "strike-defend-elbowBlock", "strike-row-leadHook", "strike-defend-roll",
      "strike-row-roundKick", "strike-defend-check", "strike-row-rearUppercut", "strike-defend-cover", "grappling-clinch-plum", "strike-row-rearKnee", "strike-row-teep",
      "strike-fighting-step-left-back", "strike-fighting-step-left-right",
    ]),
  ),
  StageBuild.scene(
    {
      id: "dojo",
      title: "Dojo",
      summary: "A teacher and two students bow in, hold a horse stance, punch, push and bow out.",
      setting: "combat",
      roles: { sensei: "teacher", student: "student", beginner: "beginner" },
    },
    ([["sensei", "m-muscular", { z: 2.4, yaw: 180 }], ["student", "f-average", { x: -1 }], ["beginner", "m-short", { x: 1 }]] as const).flatMap(([player, person, at]) =>
      StageBuild.shows(player, person, at, ["gesture-bow-polite", "martial-horse-stance", "martial-choku-zuki", "martial-tai-chi-push", "gesture-bow-polite"])),
  ),
];
