import type { IScene } from "../structures/IScene";
import { FIST_PUMP } from "./FIST_PUMP";
import { SceneBuild } from "./SceneBuild";

const { act, at, person, scene }: typeof SceneBuild = SceneBuild;

/** The celebration whose shared low five leads into the runner-up's thumbs-up. */
export const SCENE_VICTORY_LOW_FIVE: IScene = scene(
  {
    id: "victory-lap-low-five",
    title: "Victory lap with a low five",
    summary:
      "Three athletes celebrate: a fist pump, a victory pose and a low five, hands on the hips and a thumbs up, hands behind the head and a firm hand on the winner's shoulder.",
    setting: "sport",
    roles: { w1: "winner", w2: "runner-up", w3: "third" },
    needs: [],
  },
  "victory",
  [
    person("w1", "m1", 0, 0, 0, [
      act("gesture", { kind: "fistPump", count: 3, pump: FIST_PUMP }),
      act("gesture", { kind: "cheer" }),
      act("lowFive", { partner: "w2" }),
    ]),
    // Both slap with the right hand, so the runner-up stands at the winner's
    // right and faces him: neither right forearm crosses its own trunk.
    person("w2", "f1", -0.72, 0.3, 120, [
      act("rest", { left: "hip", right: "hip" }),
      act("lowFive", { partner: "w1" }),
      act("thumbsUp"),
    ]),
    person("w3", "m2", 0.55, 0.05, 270, [
      act("rest", { left: "behindHead", right: "behindHead" }),
      // Lower the hand clear of the head before reaching across the group.
      act("rest", { left: "behindHead", right: "hip" }),
      // Still the right hand that pressed from the winner's other side.
      act("firmPress", { hand: "right", target: at("w1", "shoulderLeft") }),
    ]),
  ],
);
