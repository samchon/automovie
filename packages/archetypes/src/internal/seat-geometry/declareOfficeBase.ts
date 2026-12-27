import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * A steel column and one arm of a star base, a `spoke` with a `caster` under its end, which
 * the seat repeats round the column.
 */
export function declareOfficeBase(
  metal: string,
): readonly Node<IAutoMovieModelElement>[] {
  const caster = quantity<Dimension>("caster");
  const end = (side: number): Node<IAutoMovieModelAnchor> => ({
    part: "spoke",
    align: { y: "max" },
    axes: "model",
    offset: {
      x: scaled(side, quantity<Dimension>("casterWidth")),
      y: scaled(-0.5, caster),
    },
  });
  const steel = {
    hollow: quantity<Dimension>("tube"),
    color: metal,
    surface: "steel",
    density: MATERIAL_DENSITIES.steel,
  } as const;
  return [
    {
      id: "column",
      shape: {
        type: "strut",
        radius: scaled(0.5, quantity<Dimension>("column")),
        from: { part: null, offset: { y: quantity<Dimension>("hub") } },
        to: { part: "seat", align: { y: "min" } },
      },
      ...steel,
    },
    {
      id: "spoke",
      shape: {
        type: "strut",
        radius: scaled(0.5, quantity<Dimension>("spoke")),
        from: { part: null, offset: { y: quantity<Dimension>("hub") } },
        // A spoke ends on its caster.
        to: { part: null, offset: { y: caster, z: quantity<Dimension>("base") } },
      },
      ...steel,
    },
    {
      id: "caster",
      shape: {
        type: "strut",
        radius: scaled(0.5, caster),
        from: end(-0.5),
        to: end(0.5),
      },
      color: metal,
      surface: "plastic",
      density: MATERIAL_DENSITIES.nylon,
    },
  ];
}
type Dimension = AutoMovieArchetypeSeat.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
