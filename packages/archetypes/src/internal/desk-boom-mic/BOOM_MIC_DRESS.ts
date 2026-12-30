import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";

/** A knuckle across the arm at one of its ends, as wide and as thick as the arm. */
const knuckle = (at: readonly [number, number]): IDetailForm.IPiece => ({
  dress: carvedForm("x", [
    [0, 0.86, 0.86],
    [0.12, 1, 1],
    [0.88, 1, 1],
    [1, 0.86, 0.86],
  ]),
  size: [1, [0, 1], 1],
  at: [0, at, 0],
});

/** The arms of two parallel bars, the coils of the gooseneck, the capsule and the pop screen. */
export const BOOM_MIC_DRESS: readonly IDetailForm.Row[] = [
  [/^post$/, turnedForm([
    [0.9, 0], [1, 0, 0.1], [1, 0.3], [0.8, 0.36], [0.8, 0.8], [0.94, 0.86], [0.94, 1],
  ])],
  [/^(lower|upper)Arm$/, piecedForm(knuckle([-0.5, 0.5]), knuckle([0.5, -0.5]), ...([0.32, -0.32] as const).map(
    (side): IDetailForm.IPiece => ({
      dress: carvedForm("y", [[0, 1, 1, 8], [1, 1, 1, 8]]),
      size: [0.36, [1, -1], 0.3],
      at: [0, 0, side],
    }),
  ))],
  [/^microphone$/, piecedForm(
    {
      dress: turnedForm([
        [0.4, 0], [0.42, 0.06], [0.84, 0.07], [0.96, 0.1], [1, 0.14], [1, 0.9], [0.95, 0.92], [0.95, 1],
      ]),
      size: [1, 0.62, 1],
      at: [0, -0.19, 0],
    },
    {
      dress: ribbedForm(32, [[0, 1], [0.25, 1], [0.45, 0], [0.8, 0]], [
        [0, 0.94, 0.98], [0.6, 0.94, 0.98], [0.82, 0.84, 0.88], [0.94, 0.6, 0.63], [1, 0.3, 0.3],
      ]),
      size: [1, 0.4, 1],
      at: [0, 0.3, 0],
    },
  )],
  // A thin screen stretched in a round hoop.
  [/^popFilter$/, turnedForm([
    [0, 0.42], [0.92, 0.42], [0.93, 0.1], [0.96, 0], [0.99, 0.1], [1, 0.3], [1, 0.7], [0.99, 0.9], [0.96, 1],
    [0.93, 0.9], [0.92, 0.58], [0, 0.58],
  ])],
  [/^popArm$/, windings(70, 0.88)],
  // The coils beside both arms.
  [/^(lower|upper)Spring(Left|Right)$/, windings(16, 0.55)],
];
