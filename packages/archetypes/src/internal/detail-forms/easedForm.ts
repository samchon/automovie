import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";

/** A box whose edges are cut back by a share of its shortest side. */
export function easedForm(share: number): IDetailForm.Dress {
  return <D extends string>({ size: { x, y, z } }: IDetailForm.ICell<D>) => Sketch.bevel<D>({
    width: x,
    height: y,
    depth: z,
    inset: scaled(share, {
      operator: "min", left: x, right: { operator: "min", left: y, right: z },
    }),
  });
}
