import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { flutedKnob } from "../detail-forms/flutedKnob";
import { plateForm } from "../detail-forms/plateForm";
import { ribbed } from "../detail-forms/ribbed";
import { ringForm } from "../detail-forms/ringForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slab } from "../detail-forms/slab";
import { turnedForm } from "../detail-forms/turnedForm";
import { bothEnds } from "./bothEnds";

const PLANKS = [
  [-0.5, -0.18],
  [-0.16, 0.16],
  [0.18, 0.5],
] as const;

/** Wrought wood and iron of wheeled and dragged carriers. Design choices. */
export const TIMBER_DRESS = {
  /** A barrel nave: iron hoops at both ends and a swell in the middle that holds the spokes. */
  nave: ringForm([
    [0.3, 0], [0.76, 0], [0.8, 0.02], [0.8, 0.13], [0.72, 0.14], [0.82, 0.28], [1, 0.36], [1, 0.64], [0.82, 0.72],
    [0.72, 0.86], [0.8, 0.87], [0.8, 0.98], [0.76, 1], [0.3, 1], [0, 0.98], [0, 0.02],
  ]),

  /** A spoke, square and stout in the nave and thinner toward the felloe. */
  spoke: turnedForm([[0.94, 0], [1, 0.04], [1, 0.22], [0.74, 0.42], [0.72, 0.8], [0.86, 0.96], [0.86, 1]]),

  /** A shaft, thinner behind and full toward the end that is held, whose tip is rounded. */
  shaft: turnedForm([[0.86, 0], [0.9, 0.02], [0.9, 0.5], [1, 0.72], [1, 0.97], [0.9, 0.99], [0.7, 1]]),

  /** A pole that grows thinner to its tip under an iron ferrule. */
  pole: turnedForm([[0.94, 0], [1, 0.01], [1, 0.4], [0.78, 0.94], [0.88, 0.945], [0.88, 0.985], [0.7, 1]]),

  /** The same pole from its tip. */
  poleFromTip: turnedForm([[0.7, 0], [0.88, 0.015], [0.88, 0.055], [0.78, 0.06], [1, 0.6], [1, 1]]),

  /** A swing bar, stoutest in its middle, with an iron end at each side. */
  tree: turnedForm(bothEnds([[0.7, 0], [0.8, 0.01], [0.8, 0.05], [0.7, 0.055], [1, 0.45]])),

  /** A plough's handle, thinner between its root and the grip. */
  handle: turnedForm([[1, 0], [0.82, 0.12], [0.8, 0.72], [1, 0.86], [1, 0.97], [0.92, 0.99], [0.7, 1]]),

  /** An iron tine through a beam, drawn out to a point below. */
  tine: turnedForm([[1, 0], [1, 0.7], [0.8, 0.86], [0.1, 1]]),

  /** A felled trunk with furrowed bark and sawn ends. */
  trunk: flutedKnob(18, 0.95),

  /** A squared beam with broken edges. */
  beam: roundedBox(0.1),

  /** Three planks over each other across X or Z, held by two uprights. */
  sideX: ribbed("x", PLANKS, [-0.3, 0.3]),
  sideZ: ribbed("z", PLANKS, [-0.3, 0.3]),

  /** A painted box between a foot board and a moulding under its top board. */
  moulded: bodies(
    block([[[-0.5, 0.05], [0.5, -0.05]], [-0.48, 0.48], [[-0.5, 0.05], [0.5, -0.05]]], "y"),
    block([[-0.5, 0.5], [-0.5, [-0.5, 0.18]], [-0.5, 0.5]], "y", 0.03),
    block([[-0.5, 0.5], [[0.5, -0.12], 0.5], [-0.5, 0.5]], "y", 0.03),
  ),

  /** A lid whose edge is rounded over, with a batten across each end. */
  lid: bodies(
    slab("y", [[-0.5, 0.1, 0.4], [-0.2, 0, 0.4], [0.2, 0, 0.4], [0.42, 0.3, 0.4]]),
    ...[-0.36, 0.36].map((at) => block([[[at, -0.8], [at, 0.8]], [0.3, 0.5], [[-0.5, 0.6], [0.5, -0.6]]], "z", 0.1)),
  ),

  /** A bench stuffed on top of a covered box. */
  bench: bodies(
    block([[-0.49, 0.49], [-0.5, 0.24], [-0.49, 0.49]], "y"),
    slab("y", [[0.2, 0.05, 0.12], [0.34, 0, 0.12], [0.5, 0.1, 0.12]]),
  ),

  /** A sledge's runner, whose sole turns up to its nose. */
  runner: plateForm("x", [[-1, 0.84], [-1, -1], [1, -1], [1, 1], [0.5, 1], [-0.2, 0.96], [-0.8, 0.9]]),

  /** A plough's share: one edge slants back from the point on the land side. */
  share: plateForm("y", [[-1, -1], [-0.2, -1], [1, 0.7], [1, 1], [-1, 1]]),

  /** The board that turns the furrow, raked back below and in front. */
  mouldboard: plateForm("x", [[-1, -0.2], [-0.4, -1], [1, -1], [1, 0.3], [0.2, 0.85], [-1, 1]]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
