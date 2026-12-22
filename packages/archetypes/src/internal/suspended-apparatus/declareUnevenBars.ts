import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";

/** The feet's authored thickness, metres. */
const FOOT: number = 0.07;

/** Authored reach of a foot past each bar, metres. */
const OVERHANG: number = 0.275;

/**
 * A low and a high bar whose inner diagonal decides how far apart they stand.
 * The posts' places and sections are authored.
 */
export function declareUnevenBars(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeUnevenBars.Dimension>,
  params: Pick<AutoMovieArchetypeUnevenBars.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUnevenBars.Affordance,
  AutoMovieArchetypeUnevenBars.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const lowHeight = { dimension: "lowHeight" } as const;
  const highHeight = { dimension: "highHeight" } as const;
  const diagonal = { dimension: "diagonal" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const end = { operator: "*", left: 0.5, right: length } as const;
  type Anchor = IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeUnevenBars.Dimension>;
  // Both heights measure the tops. The diagonal spans the space between rails.
  const high: Anchor = {
    part: null, offset: { y: { operator: "-", left: highHeight, right: radius } },
  };
  const low: Anchor = {
    part: null,
    cast: {
      from: { part: null, offset: { y: { operator: "-", left: lowHeight, right: radius } } },
      toward: { x: 0, y: 0, z: -1 },
      stop: { distance: { operator: "+", left: diagonal, right: diameter }, from: high },
    },
  };
  const ends = [
    { name: "right", x: -1.06 },
    { name: "left", x: 1.06 },
  ] as const;
  const bars = [
    { id: "lowBar", axis: low },
    { id: "highBar", axis: high },
  ] as const;
  /** The bar's axis at one end's post, level with the bar. */
  const at = (axis: Anchor, x: number | IAutoMovieModelDeclaration.IArithmetic<AutoMovieArchetypeUnevenBars.Dimension>): Anchor => ({
    ...axis,
    offset: { ...axis.offset, x },
  });
  /** The floor under a bar's axis at one end's post, moved along the bars' line. */
  const floor = (
    axis: Anchor,
    x: number,
    z: number = 0,
  ): Anchor => ({
    part: null,
    cast: {
      from: at(axis, x),
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null } },
    },
    offset: { z },
  });
  return {
    type: "model", location: params.location, id: params.id ?? "unevenBars",
    name: "uneven bars",
    draw,
    origin: {
      part: "highBar",
      spread: { index: 0, count: 1, to: { part: "lowBar" }, space: "around" },
    },
    parts: [
      ...ends.map(
        (side): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeUnevenBars.Dimension> => ({
          id: `foot-${side.name}`,
          color: "#535969",
          shape: {
            type: "plate",
            width: 0.14,
            thickness: FOOT,
            from: floor(low, side.x, -OVERHANG),
            to: floor(high, side.x, OVERHANG),
            lies: "above",
          },
        }),
      ),
      ...bars.flatMap((bar): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeUnevenBars.Dimension>[] => [
        {
          id: bar.id,
          color: "#b8905d",
          shape: {
            type: "strut",
            radius,
            from: at(bar.axis, { operator: "*", left: -1, right: end }),
            to: at(bar.axis, end),
          },
        },
        ...ends.map(
          (side): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeUnevenBars.Dimension> => ({
            id: `${bar.id}-post-${side.name}`,
            color: "#8a9399",
            shape: {
              type: "strut",
              radius: 0.035,
              from: {
                part: null,
                cast: {
                  from: at(bar.axis, side.x),
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null, offset: { y: FOOT } } },
                },
              },
              to: at(bar.axis, side.x),
            },
          }),
        ),
      ]),
    ],
    sites: bars.map((bar) => ({
      id: bar.id,
      kind: "bar",
      symmetry: "round",
      at: {
        part: bar.id,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
      length,
      aperture: diameter,
    })),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
