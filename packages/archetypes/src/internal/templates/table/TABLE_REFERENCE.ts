import type { AutoMovieArchetypeTable } from "../../../templates/furniture/AutoMovieArchetypeTable";
import { TABLE_LEGS } from "./TABLE_LEGS";
import { TABLE_INCH } from "./TABLE_INCH";
import { TABLE_TOP } from "./TABLE_TOP";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const TABLE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeTable.Kind, Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>>
> = {
  dining: { ...TABLE_LEGS, height: 29 * TABLE_INCH, length: 1.2, depth: 0.8, mass: 34 },
  desk: { ...TABLE_LEGS, height: 0.74, depth: 0.8, length: 1.2, mass: 30 },
  counter: { ...TABLE_TOP, height: 0.914, depth: 0.635, knee: 0.05, panel: 0.018, length: 1.8, mass: 65 },
  coffee: { ...TABLE_LEGS, length: 1.05, depth: 0.5, height: 0.45, mass: 18 },
  bar: { ...TABLE_TOP, height: 1.067, depth: 0.94, knee: 0.305, panel: 0.018, length: 1.8, mass: 79 },
  serviceCounter: { ...TABLE_TOP, height: 36 * TABLE_INCH, depth: 30 * TABLE_INCH, knee: 0.05, panel: 0.018, mass: 90 },
  workbench: { ...TABLE_LEGS, height: 0.92, length: 1.2, depth: 0.635, mass: 50 },
  pupilDesk: {
    ...TABLE_LEGS,
    top: (5 / 8) * TABLE_INCH,
    length: 24 * TABLE_INCH,
    depth: 18 * TABLE_INCH,
    mass: 33 * AutoMovieArchetypeUnits.POUND,
  },
  altar: {
    ...TABLE_TOP,
    height: 40 * TABLE_INCH,
    length: 72 * TABLE_INCH,
    depth: 30 * TABLE_INCH,
    pedestalWidth: 0.36,
    pedestalDepth: 0.53,
    pedestalInset: 0.05,
    panel: 0.025,
    gripInset: 0.03,
    gripOffset: 0.1,
    mass: 145,
  },
};
