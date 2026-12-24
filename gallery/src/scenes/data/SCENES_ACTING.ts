import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows }: typeof StageBuild = StageBuild;

/** Short pieces of business for an actor with a prop, a seat or an exit. */
export const SCENES_ACTING: readonly IScene[] = [
  scene(
    {
      id: "tray-service",
      title: "Tray service",
      summary: "A server slides a load straight on the counter, lifts it with both hands and carries a tray away.",
      setting: "everyday",
      roles: { ana: "server" },
    },
    shows("ana", "f-average", {}, ["carry-slide-on-surface", "carry-lift-two-hand", "carry-tray"]),
  ),
  scene(
    {
      id: "waiting-at-a-desk",
      title: "Waiting at a desk",
      summary: "A seated visitor listens, pats the desk and looks back toward the door.",
      setting: "everyday",
      roles: { sol: "visitor" },
    },
    shows("sol", "m-average", {}, ["everyday-sit", "idle-seated-attentive", "everyday-pat-right", "everyday-seated-hold"]),
  ),
  scene(
    {
      id: "stage-exit",
      title: "Stage exit",
      summary: "A performer crosses the stage and lets a prop fall from the hand.",
      setting: "combat",
      roles: { ari: "performer" },
      view: "side",
    },
    shows("ari", "m-average", {}, ["weapon-armed-travel", "weapon-drop"]),
  ),
];
