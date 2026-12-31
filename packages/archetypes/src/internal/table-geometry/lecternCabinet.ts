import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { outlineForm } from "../detail-forms/outlineForm";

type Dimension = AutoMovieArchetypeLectern.Dimension;

/** How far the base board stands back under the cabinet and how high it is, metres. */
const BASE = { back: 0.02, high: 0.06 } as const;

/**
 * The cabinet of a lectern: its sloping sides with broken edges over a base board that stands
 * back, and a raised panel toward the audience. Design choices.
 */
export function lecternCabinet(): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension> {
  const half = scaled(0.5, quantity<Dimension>("run"));
  const rear = difference<Dimension>(quantity("height"), quantity("seat"));
  const front = difference<Dimension>(rear, quantity("rise"));
  const foot = difference<Dimension>(half, BASE.back);
  const width = quantity<Dimension>("width");
  // The outline's X runs toward the audience after the turn that lays its depth along X.
  const across = { y: 90 } as const;
  return {
    part: "cabinet",
    form: AutoMovieArchetypeSketch.group<Dimension>([
      {
        turn: across,
        form: outlineForm<Dimension>(
          [
            { x: scaled(-1, foot), y: 0 },
            { x: foot, y: 0 },
            { x: foot, y: BASE.high },
            { x: half, y: BASE.high },
            { x: half, y: rear },
            { x: scaled(-1, half), y: front },
            { x: scaled(-1, half), y: BASE.high },
            { x: scaled(-1, foot), y: BASE.high },
          ],
          width,
          [
            [0, 0.99],
            [0.02, 1],
            [0.98, 1],
            [1, 0.99],
          ],
        ),
      },
      {
        form: AutoMovieArchetypeSketch.bevel<Dimension>({
          width: scaled(0.7, width),
          height: scaled(0.66, rear),
          depth: scaled<never>(2, PANEL),
          inset: scaled<never>(0.6, PANEL),
        }),
        offset: {
          y: sum(scaled(0.5, rear), scaled<never>(0.5, BASE.high)),
          z: scaled(-1, half),
        },
      },
    ]),
  };
}

/** How far the panel on the audience's side stands out, metres. */
const PANEL: number = 0.008;
