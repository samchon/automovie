import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";

const { bar, rimmedDisc } = ROUND_DRESSES;

/** The two ends of a frame. */
const ENDS = [1, -1] as const;

/** The board of a basketball hoop: a pane in a frame, with the shooter's square painted thick on its front. */
const BACKBOARD: IDetailForm.Dress = piecedForm(
  { dress: APPARATUS_DRESSES.sheetZ, size: [0.96, 0.93, 0.5], at: [0, 0, 0] },
  ...ENDS.flatMap((side): IDetailForm.IPiece[] => [
    { dress: APPARATUS_DRESSES.tubeY, size: [0.03, 1, 1], at: [scaled<never>(0.485, side), 0, 0] },
    { dress: APPARATUS_DRESSES.tubeX, size: [0.94, 0.05, 1], at: [0, scaled<never>(0.475, side), 0] },
    // The square is 610 mm by 457 mm on a board of 1829 mm by 1067 mm, its foot level with the ring.
    { dress: APPARATUS_DRESSES.sheetZ, size: [0.027, 0.428, 0.12], at: [scaled<never>(0.153, side), -0.145, 0.3] },
  ]),
  { dress: APPARATUS_DRESSES.sheetZ, size: [0.334, 0.047, 0.12], at: [0, 0.046, 0.3] },
  { dress: APPARATUS_DRESSES.sheetZ, size: [0.334, 0.047, 0.12], at: [0, -0.335, 0.3] },
);

/** Which form draws each part of the nets, goals and pools. */
export const COURT_DRESSES = {
  basketballHoop: [[/^backboard$/, BACKBOARD], [/^bracket$/, bar], [/^pole$/, APPARATUS_DRESSES.cappedPost]],
  roundGoal: [[/^post-/, turnedForm([
    // A sleeve in the ground holds the foot of the post.
    [1, 0], [1, 0, 1.6], [0.95, 0, 1.7], [0.95, 1],
  ])]],
  squareGoal: [[/^post-/, APPARATUS_DRESSES.tubeY], [/^crossbar$/, APPARATUS_DRESSES.tubeX]],
  poolEdge: [[/^top$/, APPARATUS_DRESSES.treadY]],
  puttingGreen: [[/^cupBottom$/, rimmedDisc]],
  tennisNet: [[/^post-/, APPARATUS_DRESSES.tubeY], [/^cord-/, bar]],
  volleyballNet: [[/^post-/, APPARATUS_DRESSES.cappedPost]],
  waterPoloGoal: [[/^post-/, APPARATUS_DRESSES.tubeY], [/^crossbar$/, APPARATUS_DRESSES.tubeX], [/^float-/, roundedBox(0.3)]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
