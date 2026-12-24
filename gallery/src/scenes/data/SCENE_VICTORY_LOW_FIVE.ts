import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** The celebration whose shared low five leads into a firm hand on the winner's shoulder. */
export const SCENE_VICTORY_LOW_FIVE: IScene = StageBuild.scene(
  {
    id: "victory-lap-low-five",
    title: "Victory lap with a low five",
    summary: "Two athletes celebrate: the winner pumps a fist, poses, shares a low five and takes a firm hand on the shoulder, and the third has the hands behind the head, then on the hips, and gives a thumbs up.",
    setting: "sport",
    roles: { w1: "winner", w3: "third" },
  },
  [
    ...StageBuild.shows("w1", "m-average", {}, ["gesture-fist-pump", "gesture-cheer-bouncing", "social-lowFive", "social-firmPress"]),
    ...StageBuild.shows("w3", "m-tall", { x: 1.4, yaw: 270 }, ["rest-behind-head", "rest-hands-on-hips-assertive", "gesture-thumbs-up"]),
  ],
);
