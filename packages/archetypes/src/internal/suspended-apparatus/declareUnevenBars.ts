import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import { SUSPENDED_COLORS } from "./SUSPENDED_COLORS";

/**
 * A low and a high bar whose inner diagonal decides how far apart they stand.
 *
 * Two feet each carry a post of either bar. A cable holds the head of every post
 * to an anchor in the floor, outward from the apparatus.
 *
 * Each rail gives between its posts as far as its channel says.
 */
export function declareUnevenBars(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeUnevenBars.Dimension>,
  params: Pick<AutoMovieArchetypeUnevenBars.IParams, "location" | "id" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUnevenBars.Affordance,
  AutoMovieArchetypeUnevenBars.Dimension
> {
  const colors = { ...SUSPENDED_COLORS.unevenBars, ...params.colors };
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
    part: null,
    offset: { y: { operator: "-", left: highHeight, right: radius } },
  };
  const low: Anchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: { operator: "-", left: lowHeight, right: radius } },
      },
      toward: { x: 0, y: 0, z: -1 },
      stop: {
        distance: { operator: "+", left: diagonal, right: diameter },
        from: high,
      },
    },
  };
  const foot = quantity<AutoMovieArchetypeUnevenBars.Dimension>("foot");
  const overhang = quantity<AutoMovieArchetypeUnevenBars.Dimension>("overhang");
  const between = quantity<AutoMovieArchetypeUnevenBars.Dimension>("between");
  const guy = scaled(
    0.5,
    quantity<AutoMovieArchetypeUnevenBars.Dimension>("guyDiameter"),
  );
  const ends = [
    { name: "right", side: -1, x: scaled(-0.5, between) },
    { name: "left", side: 1, x: scaled(0.5, between) },
  ] as const;
  const bars = [
    { id: "lowBar", axis: low, ahead: -1 },
    { id: "highBar", axis: high, ahead: 1 },
  ] as const;
  const give = bars.map(({ id }) =>
    saggingBar<AutoMovieArchetypeUnevenBars.Dimension>({
      part: id,
      start: scaled(0.5, difference(length, between)),
      span: between,
      sag: quantity<AutoMovieArchetypeUnevenBars.Dimension>("sag"),
    }),
  );
  /** The bar's axis at one end's post, level with the bar. */
  const at = (axis: Anchor, x: Measure): Anchor => ({
    ...axis,
    offset: { ...axis.offset, x },
  });
  /** The floor under a bar's axis at one end's post, moved along the bars' line. */
  const floor = (
    axis: Anchor,
    x: Measure,
    z: Measure = 0,
  ): Anchor => ({
    part: null,
    cast: {
      from: at(axis, x),
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null } },
    },
    offset: { z },
  });
  /** The floor midway between the two rails. */
  const middle: Anchor = {
    part: null,
    cast: {
      from: {
        part: "highBar",
        spread: { index: 0, count: 1, to: { part: "lowBar" }, space: "around" },
      },
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null } },
    },
  };
  return {
    type: "model", location: params.location, id: params.id ?? "unevenBars",
    name: "uneven bars",
    draw,
    bends: give.map(({ bend }) => bend),
    rig: { channels: give.flatMap(({ channels }) => channels) },
    origin: {
      part: "highBar",
      spread: { index: 0, count: 1, to: { part: "lowBar" }, space: "around" },
    },
    // The posts end in the bars' axes.
    fits: bars.map(({ id }) => ({ parts: [id, ...ends.map(({ name }) => `${id}-post-${name}`)], depth: radius })),
    parts: [
      ...ends.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeUnevenBars.Dimension> => ({
          id: `foot-${side.name}`,
          color: colors.feet,
          shape: {
            type: "plate",
            width: quantity("footWidth"),
            thickness: foot,
            from: floor(low, side.x, scaled(-1, overhang)),
            to: floor(high, side.x, overhang),
            lies: "above",
          },
        }),
      ),
      ...bars.flatMap((
        bar,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeUnevenBars.Dimension>[] => [
        {
          id: bar.id,
          color: colors.bars,
          shape: {
            type: "strut",
            radius,
            from: at(bar.axis, { operator: "*", left: -1, right: end }),
            to: at(bar.axis, end),
          },
        },
        ...ends.map(
          (
            side,
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeUnevenBars.Dimension> => ({
            id: `${bar.id}-post-${side.name}`,
            color: colors.posts,
            shape: {
              type: "strut",
              radius: scaled(0.5, quantity("post")),
              from: {
                part: null,
                cast: {
                  from: at(bar.axis, side.x),
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null, offset: { y: foot } } },
                },
              },
              to: at(bar.axis, side.x),
            },
          }),
        ),
      ]),
    ],
    lines: bars.flatMap((bar) =>
      ends.map((
        side,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelLine, AutoMovieArchetypeUnevenBars.Dimension> => ({
        id: `guy-${bar.id}-${side.name}`,
        color: colors.guys,
        radius: guy,
        from: { part: `${bar.id}-post-${side.name}`, align: { y: "max" } },
        to: {
          ...middle,
          offset: {
            x: scaled(scaled<AutoMovieArchetypeUnevenBars.Dimension>(side.side, 0.5), quantity("guySpan")),
            y: guy,
            z: scaled(scaled<AutoMovieArchetypeUnevenBars.Dimension>(bar.ahead, 0.5), quantity("guyDepth")),
          },
        },
      }))),
    sites: touching(bars.map((bar) => ({
      id: bar.id,
      symmetry: "round",
      at: {
        part: bar.id,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
      length,
      aperture: diameter,
    }))),
    relations: ends.map(({ name }) => ({
      type: "on", things: bars.map(({ id }) => `${id}-post-${name}`), of: `foot-${name}`,
    })),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}

type Measure = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeUnevenBars.Dimension>;
