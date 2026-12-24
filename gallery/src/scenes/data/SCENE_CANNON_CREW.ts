import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

/** The crew of a field gun through one drill. */
export const SCENE_CANNON_CREW: IScene = StageBuild.scene(
  {
    id: "cannon-crew",
    title: "Cannon crew",
    summary: "On a word of the chief a crew sponges, loads, rams, primes, points and fires a field gun.",
    setting: "troops",
    roles: { crew: "gun crew" },
  },
  StageBuild.shows("crew", "m-average", {}, ["cannon-drill-command"]),
);
