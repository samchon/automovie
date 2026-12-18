import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, person, scene } = SceneBuild;

/**
 * Sewn trousers worn through a squat, the posture whose strain the trousers of
 * `playgroundTrousers.FABRIC` were measured in.
 */
export const SCENE_TROUSER_SQUAT: IScene = scene(
  {
    id: "entity-trouser-bend", title: "A squat in sewn trousers", setting: "everyday", needs: [],
    summary: "Trousers cut to their wearer hang straight, fold behind the bending knees and fall straight again.",
    roles: { wearer: "squats in the trousers" },
  },
  "trouser-squat",
  [
    person("wearer", "f1", 0, 0, 0, [
      act("stand", { hold: 1 }),
      act("drillDrill", { kind: "squat", count: 1 }),
      act("stand", { hold: 1.5 }),
    ]),
  ],
  [], [], [], {},
  [{ subject: "trousers", kind: "trousers", wearer: "wearer" }],
);
