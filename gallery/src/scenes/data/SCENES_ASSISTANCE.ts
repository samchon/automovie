import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** People who walk with an aid, and one whom others help from seat to seat. */
export const SCENES_ASSISTANCE: readonly IScene[] = [
  scene(
    {
      id: "walking-with-cane",
      title: "Walking with a cane",
      summary: "The walker sets the cane ahead before each pair of steps and comes to a stop beside it.",
      setting: "everyday",
      roles: { walker: "walker" },
    },
    shows("walker", "m-average", {}, ["locomotion-aid-walk"]),
  ),
  scene(
    {
      id: "walking-with-walker",
      title: "Walking with a walker",
      summary: "The walker sets the frame ahead with both hands, follows with one foot after the other, and stops behind it.",
      setting: "everyday",
      roles: { walker: "walker" },
    },
    shows("walker", "m-short", {}, ["locomotion-aid-walk-frame"]),
  ),
  scene(
    {
      id: "walking-with-crutch",
      title: "Walking with a forearm crutch",
      summary: "The walker goes between two crutches: one crutch, the foot of the other side, the other crutch and the other foot.",
      setting: "everyday",
      roles: { walker: "walker" },
    },
    shows("walker", "f-average", {}, ["locomotion-crutches-fourPoint"]),
  ),
  scene(
    {
      id: "supported-chair-to-bed",
      title: "From the chair to the bed",
      summary: "A recipient is helped up from a seat, walks a few steps between two helpers, and is held until they sit again.",
      setting: "everyday",
      roles: { recipient: "recipient and helpers" },
    },
    shows("recipient", "f-average", {}, ["social-act-help-up-seat", "social-support-walk", "social-act-help-sit"]),
  ),
];
