import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BALANCE_COLORS } from "./BALANCE_COLORS";

/**
 * A foot platform on an upright pole that stands on its tip.
 *
 * A strap arches over the foot from edge to edge. A brace rises from the
 * platform's outer edge to a cuff that is open in front.
 */
export function declareStilt(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStilt.Dimension>,
  params: Pick<AutoMovieArchetypeStilt.IParams, "location" | "id" | "strap" | "brace" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  const colors = { ...BALANCE_COLORS.stilt, ...params.colors };
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const width = { dimension: "width" } as const;
  const platform = { dimension: "platform" } as const;
  const poleDiameter = { dimension: "poleDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: poleDiameter } as const;
  const { strap, brace } = params;
  const half = scaled(0.5, width);
  const rise = quantity<Dimension>("strapRise");
  const band = quantity<Dimension>("strapThickness");
  const cuff = scaled(0.5, quantity<Dimension>("cuff"));
  const wall = quantity<Dimension>("cuffWall");
  const cuffHeight = quantity<Dimension>("cuffHeight");
  /** Half the cuff's gap, which lies in front, a quarter turn from `+X`. */
  const gap = scaled(0.5, quantity<Dimension>("cuffOpening"));
  const calf = {
    part: null,
    offset: { y: sum(height, quantity<Dimension>("brace")) },
  } as const;

  return {
    type: "model", location: params.location, id: params.id ?? "stilt",
    name: "stilt",
    draw,
    parts: [
      {
        id: "pole",
        color: colors.pole,
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: "platform", align: { y: "min" } },
        },
      },
      {
        id: "platform",
        color: colors.platform,
        shape: {
          type: "box",
          width,
          height: platform,
          depth: length,
        },
      },
      ...(strap === undefined ? [] : [{
        id: "strap", color: colors.strap, surface: "leather",
        shape: {
          type: "extrusion", depth: quantity<Dimension>("strapWidth"),
          outer: [
            { center: { x: 0, y: 0 }, radii: { x: half, y: sum(rise, band) }, from: 0, to: 180 },
            { center: { x: 0, y: 0 }, radii: { x: difference(half, band), y: rise }, from: 180, to: 0 },
          ],
        },
      } satisfies Part]),
      ...(brace === undefined ? [] : [
        {
          id: "brace", color: colors.brace, surface: "aluminium",
          shape: {
            type: "strut", radius: scaled(0.5, quantity<Dimension>("braceDiameter")),
            from: { part: "platform", align: { x: "max", y: "center" } },
            // It ends in the cuff's wall, on the outer side.
            to: { ...calf, offset: { ...calf.offset, x: sum(cuff, scaled(0.5, wall)) } },
          },
        } satisfies Part,
        {
          id: "cuff", color: colors.cuff,
          shape: {
            type: "tube", segments: 13, arc: { from: sum(90, gap), to: difference(450, gap) },
            stations: [-0.5, 0.5].map((share) => ({ y: scaled(share, cuffHeight), outer: sum(cuff, wall), inner: cuff })),
          },
        } satisfies Part,
      ]),
    ],
    fits: brace === undefined
      ? []
      : [{ parts: ["platform", "brace", "cuff"], depth: scaled(0.5, quantity<Dimension>("braceDiameter")) }],
    connections: [
      ...(strap === undefined ? [] : [
        { parent: { part: "platform", align: { y: "max" as const } }, child: { part: "strap" } },
      ]),
      ...(brace === undefined ? [] : [{ parent: calf, child: { part: "cuff" } }]),
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    sites: touching([
      {
        id: "foot",
        at: { part: "platform", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
        width: poleDiameter,
        depth: poleDiameter,
      },
      ...(brace === undefined ? [] : [{
        id: "calf" as const,
        at: { part: "cuff" },
        radius: cuff,
      }]),
    ]),
    relations: [
      { type: "on", things: ["pole", ...(strap === undefined ? [] : ["strap"])], of: "platform" },
      ...(brace === undefined ? [] : [{ type: "apart", things: ["cuff"], from: ["platform"] } as const]),
    ],
    physics: { mass, material: "wood" },
  };
}

type Dimension = AutoMovieArchetypeStilt.Dimension;
