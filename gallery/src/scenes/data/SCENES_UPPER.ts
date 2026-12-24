import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** Hands, head and face of one person who stands. */
export const SCENES_UPPER: readonly IScene[] = [
  scene(
    {
      id: "upper-explanation",
      title: "A short explanation",
      summary: "A speaker waves, opens his palms, points, counts, nods and gives a thumbs up.",
      setting: "everyday",
      roles: { sam: "speaker" },
    },
    shows("sam", "m-average", {}, ["gesture-wave-friendly", "gesture-palms-up", "co-speech-deictic-index-right", "co-speech-enumerate-extend-index-first", "head-gesture-nod", "gesture-thumbs-up"]),
  ),
  scene(
    {
      id: "upper-bench-break",
      title: "A pause at the bench",
      summary: "A worker wipes her mouth, rolls her neck, stretches, rests her hands on her hips and pats the bench to end her break.",
      setting: "work",
      roles: { lee: "worker" },
    },
    shows("lee", "f-average", {}, ["hand-face-wipe-mouth", "self-neck-roll", "self-stretch", "rest-hands-on-hips-exasperated", "everyday-pat-right"]),
  ),
  scene(
    {
      id: "upper-hat",
      title: "Choosing a hat",
      summary: "A guest studies a hat with the chin on a fist, puts it on, lifts the chin, bows a little and gives a victory sign.",
      setting: "everyday",
      roles: { tai: "guest" },
    },
    shows("tai", "f-short", {}, ["rest-chin-on-fist", "dress-hat", "head-gesture-chin-lift", "gesture-bow-polite", "gesture-victory-chest-out", "head-gesture-nod"]),
  ),
  scene(
    {
      id: "upper-hammer",
      title: "Driving a nail",
      summary: "A carpenter drives a nail with a hammer, turns a screw and rubs his hands.",
      setting: "work",
      roles: { pat: "carpenter" },
    },
    shows("pat", "m-muscular", {}, ["tool-hammer", "tool-screwdriver", "gesture-rub-hands-anticipation"]),
  ),
];
