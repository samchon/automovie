import type { IDetailForm } from "../detail-forms/IDetailForm";
import { bodies } from "../detail-forms/bodies";
import { cutOut } from "../detail-forms/cutOut";
import { pocket } from "../detail-forms/pocket";
import { slab } from "../detail-forms/slab";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** Planed bars, a ledge with a groove for the brushes and a canvas nailed over its stretcher. */
export const EASEL_DRESS: readonly IDetailForm.Row[] = [
  [/^leg-?1$/, PROP_DRESSES.timberY],
  [/^crossbar$/, PROP_DRESSES.timberX],
  [/^ledge$/, bodies(cutOut("x", [-0.5, 0.5], [
    [-0.45, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.14, 0.5], [-0.18, 0.28], [-0.35, 0.28], [-0.39, 0.5], [-0.45, 0.5],
    [-0.5, 0.35], [-0.5, -0.4],
  ]))],
  // The painter sees the closed face toward -Z, and the bars stand open behind it.
  [/^canvas$/, bodies(slab("z", [[-0.5, 0], [0.5, 0]], [
    pocket(-0.35, 0.5, [[-0.5, 2], [0.5, -2]], [[-0.5, 2], [0.5, -2]]),
  ]))],
];
