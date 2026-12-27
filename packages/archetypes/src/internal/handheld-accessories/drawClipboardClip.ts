import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { outlineForm } from "../detail-forms/outlineForm";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";

/** The clip's bent sheet from its jaw to the bead that a thumb presses. */
export function drawClipboardClip(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const jaw = scaled<Dimension>(-1, quantity("clipLength"));
  const rise = quantity<Dimension>("clipRise");
  const tail = quantity<Dimension>("clipTail");
  const sheet = quantity<Dimension>("clipThickness");
  const kick = sum<Dimension>(rise, quantity("clipKick"));
  const bead = scaled<Dimension>(BEAD, sheet);
  return [
    {
      part: "clip",
      form: outlineForm<Dimension>(
        [
          { x: jaw, y: 0 },
          { x: 0, y: rise },
          {
            center: { x: difference(tail, bead), y: sum(kick, bead) },
            radii: { x: bead, y: bead },
            from: -90,
            to: 150,
          },
          { x: 0, y: sum(rise, sheet) },
          { x: jaw, y: sheet },
        ],
        quantity("clipWidth"),
        [
          [0, 1],
          [1, 1],
        ],
      ),
    },
  ];
}

type Dimension = StationeryDrawDimension;

/** Radius of the bead that the sheet is rolled into at its tail, in its own thicknesses. */
const BEAD: number = 1.2;
