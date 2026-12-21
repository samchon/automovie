import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { FIST_PUMP } from "./FIST_PUMP";
import { SceneBuild } from "./SceneBuild";

const { act, person, scene }: typeof SceneBuild = SceneBuild;

const LOW_FIVE_PARTICIPANTS = [
  { performer: "w1", action: "low-five-w1", side: "right", role: "initiator" },
  { performer: "w2", action: "low-five-w2", side: "right", role: "responder" },
] as const;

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
      act("gesture", galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP })),
      act("gesture", galleryGestureStroke({ kind: "cheer" })),
      act(
        "lowFive",
        {
          approach: 0.35,
          hold: 0.25,
          withdraw: 0.35,
          width: 0.09,
          role: "initiator",
          participants: LOW_FIVE_PARTICIPANTS,
        },
        { anchor: "low-five-w1" },
      ),
    ]),
    // Both slap with the right hand, so the runner-up stands at the winner's
    // right and faces him: neither right forearm crosses its own trunk.
    person("w2", "f1", -0.72, 0.3, 120, [
      act("rest", { left: "hip", right: "hip", hold: 0.8, approach: 0.35 }),
      act(
        "lowFive",
        {
          approach: 0.35,
          hold: 0.25,
          withdraw: 0.35,
          width: 0.09,
          role: "responder",
          participants: LOW_FIVE_PARTICIPANTS,
        },
        { anchor: "low-five-w2" },
      ),
      act("thumbsUp"),
    ]),
    person("w3", "m2", 0.55, 0.05, 270, [
      act("rest", { left: "behindHead", right: "behindHead", hold: 0.8, approach: 0.35 }),
      // Both hands leave the paired head rest before the right arm reaches.
      act("rest", { left: "hip", right: "hip", hold: 0.8, approach: 0.35 }),
      // Still the right hand that pressed from the winner's other side.
      act("firmPress", {
        side: "right",
        approach: 0.35,
        hold: 0.6,
        withdraw: 0.35,
        delay: 0.15,
        target: { type: "site", entity: "w1", site: "shoulderLeft" },
      }),
    ]),
  ],
);
