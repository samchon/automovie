import type { IScene } from "../structures/IScene";
import { StageBuild } from "./StageBuild";

const { scene, shows, walks }: typeof StageBuild = StageBuild;

/** Short takes that show how separate actions share a performance. */
export const GALLERY_MOTION_EXAMPLES: readonly IScene[] = [
  scene(
    {
      id: "collect-and-shoot",
      title: "Collect and shoot",
      summary: "A player walks up to a ball, gathers it from the floor and shoots from a settled stance.",
      setting: "sport",
      roles: { nia: "player" },
      view: "side",
    },
    [
      walks("nia", { nia: { person: "f-tall", from: { z: -2 }, to: [{ z: 0 }] } }),
      ...shows("nia", "f-tall", {}, ["throw-field-grounder", "sport-ball-setShot"]),
    ],
  ),
  scene(
    {
      id: "waiting-room",
      title: "Waiting room",
      summary: "A visitor sits, shifts across the seat, stands up, checks the time and leaves.",
      setting: "everyday",
      roles: { sol: "visitor" },
    },
    [
      ...shows("sol", "m-average", {}, ["everyday-sit", "seated-shift-left", "seated-rise-thighs", "face-check-watch"]),
      walks("sol", { sol: { person: "m-average", to: [{ x: 0.2, z: 1.5 }] } }),
    ],
  ),
  scene(
    {
      id: "floor-circuit",
      title: "Floor circuit",
      summary: "One athlete does push-ups and holds a plank while another squats and returns to standing.",
      setting: "gym",
      roles: { ana: "athlete", bo: "athlete" },
    },
    [
      ...shows("ana", "f-average", { x: -0.7 }, ["mat-push-up-standard", "mat-plank"]),
      ...shows("bo", "m-average", { x: 0.7 }, ["exercise-squat-half", "exercise-squat-half", "crouch-partial", "everyday-stand"]),
    ],
  ),
];
