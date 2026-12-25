import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { PELL_COLORS } from "./PELL_COLORS";

type Dimension = AutoMovieArchetypePell.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** The four ways a foot and its brace leave the post. */
const SIDES = [
  { name: "Left", x: 1, z: 0 },
  { name: "Right", x: -1, z: 0 },
  { name: "Front", x: 0, z: 1 },
  { name: "Back", x: 0, z: -1 },
] as const;

/**
 * One upright post struck on its `+Z` side, on four braced feet or let into the
 * ground.
 */
export function declarePell(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePell.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePell.Affordance, Dimension> {
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  const radius = scaled(0.5, diameter);
  const span = scaled(0.5, quantity<Dimension>("footSpan"));
  const footWidth = quantity<Dimension>("footWidth");
  const footHeight = quantity<Dimension>("footHeight");
  const brace = quantity<Dimension>("braceWidth");
  const buried = quantity<Dimension>("buried");
  const { wood } = { ...PELL_COLORS, ...params.colors };
  const parts: Node<IAutoMovieModelElement>[] = [];
  const connections: Node<IAutoMovieModelConnection>[] = [];
  if (params.footing === "ground") {
    parts.push({
      id: "post",
      color: wood,
      shape: { type: "cylinder", radius, height: sum(height, buried) },
    });
    connections.push({
      parent: { part: null, offset: { y: scaled(-1, buried) } },
      child: { part: "post", align: { y: "min" } },
    });
  } else {
    parts.push({
      id: "post",
      color: wood,
      shape: { type: "cylinder", radius, height },
    });
    connections.push({
      parent: { part: null },
      child: { part: "post", align: { y: "min" } },
    });
    const run = { operator: "-", left: span, right: radius } as const;
    for (const { name, x, z } of SIDES) {
      const middle = scaled(0.5, sum(span, radius));
      parts.push(
        {
          id: `foot${name}`,
          color: wood,
          shape: {
            type: "box",
            width: x === 0 ? footWidth : run,
            height: footHeight,
            depth: x === 0 ? run : footWidth,
          },
        },
        {
          id: `brace${name}`,
          color: wood,
          shape: {
            type: "strut",
            section: { width: brace, depth: brace },
            from: {
              part: `foot${name}`,
              align: {
                x: x === 0 ? "center" : x > 0 ? "max" : "min",
                y: "max",
                z: z === 0 ? "center" : z > 0 ? "max" : "min",
              },
              offset: { x: scaled(-x, brace), z: scaled(-z, brace) },
            },
            to: {
              part: null,
              offset: {
                x: scaled(x, radius),
                y: quantity<Dimension>("braceHeight"),
                z: scaled(z, radius),
              },
            },
          },
        },
      );
      connections.push({
        parent: {
          part: null,
          offset: { x: scaled(x, middle), z: scaled(z, middle) },
        },
        child: { part: `foot${name}`, align: { y: "min" } },
      });
    }
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "pell",
    name: "pell",
    draw,
    parts,
    // Each brace ends in its foot and in the post's side.
    fits: params.footing === "ground"
      ? []
      : [
          {
            parts: ["post", ...SIDES.flatMap(({ name }) => [`foot${name}`, `brace${name}`])],
            depth: scaled(0.5, brace),
          },
        ],
    connections,
    sites: touching([
      {
        id: "target",
        at: {
          part: null,
          offset: { y: scaled(0.5, height), z: radius },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: diameter,
        depth: height,
      },
      { id: "top", at: { part: "post", align: { y: "max" } } },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
