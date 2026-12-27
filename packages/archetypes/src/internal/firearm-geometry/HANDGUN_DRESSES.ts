import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { plateForm } from "../detail-forms/plateForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { workedEdge } from "../detail-forms/workedEdge";
import { GUN_DRESSES } from "./GUN_DRESSES";
import { LOCK_DRESS } from "./LOCK_DRESS";

const PISTOL: readonly IDetailForm.Row[] = [
  // The well stays open in a grip with round corners.
  [/^grip$/, workedEdge("x", [[0, 0.03], [0.01, 0], [0.99, 0], [1, 0.02]], 0.2)],
  [/^trigger$/, GUN_DRESSES.trigger],
  // The base plate stands out below the body.
  [/^magazine$/, {
    type: "finish",
    bodies: [
      { form: { type: "block", edge: 0.001, corner: 0.004 }, size: { x: [1, -0.0005], z: [1, -0.0015] } },
      { form: { type: "block", edge: 0.001, corner: 0.005 }, size: { y: [0, 0.0035] }, at: { y: [-1, 0.0035] } },
    ],
  }],
  [/^barrel$/, ROUND_DRESSES.easedRing],
  // The dust cover ahead of the grip.
  [/^frame$/, roundedBox(0.16)],
];

/** The visible parts of each frame that a dress fills whole. Design choices. */
export const HANDGUN_DRESSES: Readonly<Record<AutoMovieArchetypeHandgun.Frame, readonly IDetailForm.Row[]>> = {
  fullSize: PISTOL,
  compact: PISTOL,
  revolver: [
    // A handle that narrows behind the trigger and flares to its foot.
    [/^grip$/, carvedForm("y", [
      [0, 0.94, 0.94, 6], [0.03, 1, 1, 6], [0.18, 0.92, 1, 4], [0.42, 0.72, 0.94, 2.8, -0.12],
      [0.7, 0.64, 0.84, 2.6, -0.32], [0.88, 0.68, 0.84, 2.8, -0.32], [1, 0.76, 0.9, 3.2, -0.24],
    ])],
    [/^trigger$/, GUN_DRESSES.trigger],
    [/^frame$/, workedEdge("x", [[0, 0.02], [0.01, 0], [1, 0]])],
    [/^strap$/, roundedBox(0.12)],
    [/^gate$/, roundedBox(0.25)],
    [/^barrel$/, ROUND_DRESSES.easedRing],
    // A blade whose front slopes down to the muzzle.
    [/^front-sight$/, plateForm("x", [[-1, -1], [1, -1], [1, -0.2], [0.8, 0.4], [0.2, 0.85], [-0.6, 1], [-1, 1]], [], { inset: 0, run: 0.5 })],
    [/^hammer$/, GUN_DRESSES.hammer],
  ],
  flintlock: [
    // A swelling butt with a turned cap.
    [/^grip$/, carvedForm("y", [
      [0, 0.6, 0.6, 2.4], [0.04, 0.9, 0.92, 2.4], [0.12, 1, 1, 2.4], [0.2, 0.92, 0.94, 2.4], [0.22, 0.8, 0.86, 2.4],
      [0.5, 0.66, 0.8, 2.4, -0.1], [0.8, 0.74, 0.88, 2.6, -0.16], [1, 0.9, 1, 3, -0.08],
    ])],
    [/^stock$/, edgedForm("z", "y", 0.3, [[0, 0.1], [0.03, 0], [1, 0]])],
    [/^fore-stock$/, workedEdge("x", [[0, 0], [0.985, 0], [1, 0.02]])],
    ...LOCK_DRESS,
  ],
};
