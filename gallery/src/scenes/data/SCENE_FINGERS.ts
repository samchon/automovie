import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** Four people whose fingers work each on a thing of their own. */
export const SCENE_FINGERS: IScene = StageBuild.scene(
  {
    id: "fingers",
    title: "Fingers at work",
    summary: "A typist enters a note, a pianist and a guitarist play a phrase, and a writer turns her pen after writing and taps a reply on her phone.",
    setting: "work",
    roles: { typ: "typist", pia: "pianist", gui: "guitarist", wri: "writer" },
  },
  [
    ...StageBuild.shows("typ", "f-average", { x: -3.3 }, ["everyday-type-standing", "everyday-type-pause"]),
    ...StageBuild.shows("pia", "f-tall", { x: -1.1 }, ["handling-play-piano", "handling-play-piano-pedal"]),
    ...StageBuild.shows("gui", "m-average", { x: 1.1 }, ["handling-play-guitar-lap", "ensemble-guitar-fingerpick"]),
    ...StageBuild.shows("wri", "f-short", { x: 3.3 }, ["handling-write-stroke", "finger-regrasp-twist", "finger-text-reply"]),
  ],
);
