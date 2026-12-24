import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** The five arms of a star base, which keep a turned sitter from tipping. */
const SPOKES = [0, 1, 2, 3, 4] as const;

/** A steel column on a five-star base with a caster under each spoke's end. */
export function declareOfficeBase(
  metal: string,
): readonly Node<IAutoMovieModelElement>[] {
  const caster = quantity<Dimension>("caster");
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
    ...SPOKES.map(
      (k): Node<IAutoMovieModelElement> => ({
        id: `spoke-${k}`,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("spoke")),
          from: { part: null, offset: { y: quantity<Dimension>("hub") } },
          // A spoke ends on its caster.
          to: {
            part: null,
            offset: { y: caster },
            turn: { y: 72 * k },
            reach: { z: quantity<Dimension>("base") },
          },
        },
        ...steel,
      }),
    ),
    ...SPOKES.map((k): Node<IAutoMovieModelElement> => {
      const end = (side: number): Node<IAutoMovieModelAnchor> => ({
        part: `spoke-${k}`,
        align: { y: "max" },
        axes: "model",
        offset: {
          x: scaled(side, quantity<Dimension>("casterWidth")),
          y: scaled(-0.5, caster),
        },
      });
      return {
        id: `caster-${k}`,
        shape: {
          type: "strut",
          radius: scaled(0.5, caster),
          from: end(-0.5),
          to: end(0.5),
        },
        color: metal,
        surface: "plastic",
        density: MATERIAL_DENSITIES.nylon,
      };
    }),
  ];
}
