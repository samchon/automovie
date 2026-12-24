import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { sewnTrousers } from "./sewnTrousers";

const { act, person, staged } = SceneBuild;

/**
 * Sewn trousers worn through a squat, the posture whose strain the cloth of
 * `sewnTrousers` was measured in.
 */
export const SCENE_TROUSER_SQUAT: IScene = staged(
  {
    id: "entity-trouser-bend", title: "A squat in sewn trousers", setting: "everyday", needs: [],
    summary: "Trousers cut to their wearer hang straight, fold behind the bending knees and fall straight again.",
    roles: { wearer: "squats in the trousers" },
  },
  "trouser-squat",
  { wearer: "f1" },
  ({ wearer: { body } }, compiler) => ({
    performers: [
      person("wearer", body, 0, 0, 0, [
        act("stand", { hold: 1 }),
        act("drillDrill", {
          kind: "squat",
          side: "right",
          count: 1,
          enter: 0.4,
          reach: 0.9,
          hold: 0.3,
          return: 0.9,
          release: 0.4,
          effort: {
            pitch: 12,
            joints: {
              leftUpperLeg: { flexion: 95 },
              rightUpperLeg: { flexion: 95 },
              leftLowerLeg: { flexion: 105 },
              rightLowerLeg: { flexion: 105 },
            },
          },
        }),
        act("stand", { hold: 1.5 }),
      ]),
    ],
    garments: [
      sewnTrousers("trousers", "wearer", ArchetypeRegistry.requireValue(
        compiler.model.product(PlaygroundBodies.source(body, "wearer"), { type: "tailorMeasurements" }),
      )),
    ],
  }),
);
