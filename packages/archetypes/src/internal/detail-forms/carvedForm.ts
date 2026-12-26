import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";
import { straightSpine } from "./straightSpine";

/** Rounded sections along an axis, straight from one to the next. */
export function carvedForm(
  axis: IDetailForm.Axis,
  stations: readonly IDetailForm.Station[],
): IDetailForm.Dress {
  return <D extends string>(cell: IDetailForm.ICell<D>) => {
    const { spine, across: [u, v] } = straightSpine(cell, axis);
    return Sketch.sweep<D>({
      correspondence: "parameter",
      spine,
      stations: stations.map(([at, wide, high, power = 2, du = 0, dv = 0]) => ({
        at,
        section: {
          type: "superellipse",
          right: scaled(0.5 * wide, u),
          left: scaled(0.5 * wide, u),
          up: scaled(0.5 * high, v),
          down: scaled(0.5 * high, v),
          exponents: { upperRight: power, upperLeft: power, lowerLeft: power, lowerRight: power },
          centre: { x: scaled(0.5 * du, u), y: scaled(0.5 * dv, v) },
        },
      })),
    });
  };
}
