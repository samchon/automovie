import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** Contact and force: hands on the floor, a load that stays or follows, things let go, and pushes. */
export const SCENES_INTERACTION: readonly IScene[] = [
  scene(
    {
      id: "hands-down-and-up",
      title: "Hands down and up",
      summary: "An athlete goes down from a stand three times: onto hands and knees, into a plank and into a pike over both palms.",
      setting: "gym",
      roles: { ath: "athlete" },
      view: "side",
    },
    shows("ath", "m-average", {}, ["terrain-support-all-fours", "floor-hold-plank", "floor-hold-downwardDog"]),
  ),
  scene(
    {
      id: "stuck-sled",
      title: "A sled that will not move",
      summary: "An athlete leans on the two bars of a heavy load that does not move, shakes his head, tries again and stands with his hands on his hips.",
      setting: "gym",
      roles: { ath: "athlete" },
      view: "side",
    },
    shows("ath", "m-muscular", {}, ["push-pull-press", "head-gesture-shake-left", "push-pull-press", "rest-hands-on-hips-exasperated"]),
  ),
  scene(
    {
      id: "trailing-sled",
      title: "Dragging a sled",
      summary: "An athlete takes the two bars of a load behind her, drags it along the floor and lets go.",
      setting: "gym",
      roles: { ath: "athlete" },
      view: "side",
    },
    shows("ath", "f-muscular", {}, ["push-pull-drag"]),
  ),
  scene(
    {
      id: "letting-go",
      title: "Letting go",
      summary: "A guest drops one cup, turns up her palms, drops a second and covers her face.",
      setting: "everyday",
      roles: { gst: "guest" },
    },
    shows("gst", "f-average", {}, ["release-dropped-cup", "gesture-palms-up", "release-dropped-cup", "gesture-facepalm"]),
  ),
  scene(
    {
      id: "balance-impulse",
      title: "Three pushes",
      summary: "A participant takes pushes from behind, the side and the front, and finds his balance after each.",
      setting: "gym",
      roles: { bal: "participant" },
      view: "side",
    },
    shows("bal", "m-average", {}, ["reaction-perturbed", "reaction-shoved-side", "reaction-stagger-ahead", "head-gesture-nod"]),
  ),
];
