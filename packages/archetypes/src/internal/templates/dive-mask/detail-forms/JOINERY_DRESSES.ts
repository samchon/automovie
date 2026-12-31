import type { IDetailForm } from "./IDetailForm";
import { bodies } from "./bodies";
import { carvedForm } from "./carvedForm";
import { easedForm } from "./easedForm";
import { easedRound } from "./easedRound";
import { framed } from "./framed";
import { pocket } from "./pocket";
import { slab } from "./slab";
import { slabForm } from "./slabForm";
import { turnedForm } from "./turnedForm";

/** Boards, legs, handles and frames that furniture, doors and cabinets share. Design choices. */
export const JOINERY_DRESSES = {
  /** A sawn board, a folded sheet or a pane whose edges are broken. */
  board: easedForm(0.08),

  /** A table top or a sill across Y: a rolled upper edge over an undercut lower one. */
  top: bodies(slab("y", [
    // Alike on both sides of its widest place, so that no smooth edge stands out beyond the cell.
    [-0.5, 0.45, 0.5], [-0.2, 0.08, 0.5], [0.1, 0, 0.5], [0.4, 0.08, 0.5], [0.5, 0.2, 0.5],
  ])),

  /** A square post up Y with chamfered edges, a waist at its foot and a cap. */
  post: bodies(
    slab("y", [[-0.5, 0.08, 0.1], [[0.5, -0.5], 0.08, 0.1]]),
    slab("y", [[[0.5, -0.42], 0.03, 0.12], [[0.5, -0.3], 0, 0.12], [[0.5, -0.12], 0, 0.12], [0.5, 0.16, 0.12]]),
    slab("y", [[-0.5, 0, 0.1], [[-0.5, 0.5], 0, 0.1]]),
  ),

  /** A turned wooden leg from its foot up: a tapered shaft under a square block. */
  turnedLeg: turnedForm([
    [0.5, 0], [0.62, 0, 0.12], [0.62, 0.05], [0.7, 0.07], [0.6, 0.09], [0.86, 0.62], [0.95, 0.76],
    [0.72, 0.79], [1, 0.82], [1, 0.85], [0.8, 0.87], [1, 0.9], [1, 1],
  ]),

  /** A steel tube from its foot up, on a glide wider than itself. */
  tubeLeg: turnedForm([
    [0.8, 0], [1, 0, 0.2], [1, 0, 1], [0.9, 0, 1.3], [0.88, 0, 1.3], [0.88, 1],
  ]),

  /** A square leg that narrows to its foot. */
  taperedLeg: carvedForm("y", [[0, 0.66, 0.66, 14], [0.86, 1, 1, 14], [1, 1, 1, 14]]),

  /** A baluster with a bead at each end of its swelling shaft. */
  spindle: turnedForm([
    [0.8, 0], [0.8, 0.05], [1, 0.06], [1, 0.09], [0.66, 0.11], [0.84, 0.3], [0.94, 0.5], [0.84, 0.7],
    [0.66, 0.89], [1, 0.91], [1, 0.94], [0.8, 0.95], [0.8, 1],
  ]),

  /** The bar of a pull. */
  pull: easedRound(0.3),

  /** The foot of a pull or a rail from the face up: a rose on the face and a slim neck. */
  rose: turnedForm([
    [1.6, 0], [1.6, 0, 0.3], [1.35, 0, 0.5], [0.8, 0, 0.62], [0.76, 0, 0.8], [0.76, 1],
  ]),

  /** A wheel under a leg: a tread on a disc that lies back between them. */
  caster: turnedForm([
    [0, 0.1], [0.3, 0.1], [0.34, 0.22], [0.6, 0.24], [0.66, 0.06], [0.72, 0], [0.92, 0], [1, 0.14],
    [1, 0.86], [0.92, 1], [0.72, 1], [0.66, 0.94], [0.6, 0.76], [0.34, 0.78], [0.3, 0.9], [0, 0.9],
  ]),

  /** A door or a drawer front across Z: a frame round one raised panel on each face. */
  leaf: framed("z", { wide: 2 }, true),

  /** A slatted frame across Y, such as the underframe of a bed or a duckboard. */
  slatted: framed("y", { wide: 0.4 }, false, [1, 9]),

  /** A folded channel along Z, open toward -X. */
  channelLeft: slabForm("z", [
    [1, -1], [1, 1], [-1, 1], [-1, 0.86], [0.5, 0.86], [0.5, -0.86], [-1, -0.86], [-1, -1],
  ], [[0, 1], [1, 1]]),

  /** A folded channel along Z, open toward +X. */
  channelRight: slabForm("z", [
    [-1, 1], [-1, -1], [1, -1], [1, -0.86], [-0.5, -0.86], [-0.5, 0.86], [1, 0.86], [1, 1],
  ], [[0, 1], [1, 1]]),

  /** A moulded tray across Y with a rim round its field. */
  tray: bodies(slab("y", [[-0.5, 0.35, 1.2], [0, 0.04, 1.2], [0.5, 0, 1.2]], [
    pocket(0.2, 0.5, [[-0.5, 0.6], [0.5, -0.6]], [[-0.5, 0.6], [0.5, -0.6]], 0.8),
  ])),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
