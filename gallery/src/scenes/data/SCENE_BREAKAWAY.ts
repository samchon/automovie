import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** A thing that breaks without a person near it. */
export const SCENE_BREAKAWAY: IScene = StageBuild.scene(
  {
    id: "breakaway",
    title: "Breakaway block",
    summary: "A scored block drops to the ground, splits at contact, and its pieces slide apart.",
    setting: "work",
    roles: {},
  },
  // Nobody is in it, so whoever is named plays nothing.
  [{ id: "block", plays: { type: "case", name: "flung-block-breaks", person: "f-average" } }],
);
