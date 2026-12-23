import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelLine,
} from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypePullUpBar.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * A round bar along X, level between two uprights just outside its ends.
 *
 * Each upright stands on a floor plate. With guys, two cables hold the head of
 * each to anchors in the floor, one ahead of the bar and one behind.
 */
export function declarePullUpBar(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePullUpBar.IParams,
  guyed: boolean,
): IAutoMovieModelDeclaration<AutoMovieArchetypePullUpBar.Affordance, Dimension> {
  const height = quantity<Dimension>("height");
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const upright = quantity<Dimension>("upright");
  const plate = quantity<Dimension>("plate");
  const plateThickness = quantity<Dimension>("plateThickness");
  const guy = scaled(0.5, quantity<Dimension>("guyDiameter"));
  const radius = scaled(0.5, diameter);
  const uprights = [
    { name: "left", side: 1 },
    { name: "right", side: -1 },
  ] as const;
  /** On an upright's axis, one radius outside the end of the bar. */
  const axis = (side: 1 | -1, y: IAutoMovieModelDeclaration.IBind<number, Dimension>): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x: scaled(side * 0.5, length), y },
    reach: { x: scaled(side, upright) },
  });
  return {
    type: "model", location: params.location, id: params.id ?? "pullUpBar",
    name: params.kind === "gym" ? "pull-up bar" : "horizontal bar",
    draw,
    parts: [
      {
        // @todo The bar stays straight under a swing. The engine's elastic rod,
        // which bends by its load and springs back, replaces this stiff one.
        id: "bar",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(-0.5, length), y: height } },
          to: { part: null, offset: { x: scaled(0.5, length), y: height } },
        },
      },
      ...uprights.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => [
        {
          id: `upright-${name}`,
          color: "#5a5f66",
          shape: {
            type: "strut",
            radius: upright,
            from: axis(side, plateThickness),
            to: axis(side, sum(height, radius)),
          },
        },
        {
          id: `plate-${name}`,
          color: "#5a5f66",
          shape: { type: "box", width: plate, height: plateThickness, depth: plate },
        },
      ]),
    ],
    connections: uprights.map(({ name, side }) => ({
      parent: axis(side, 0),
      child: { part: `plate-${name}`, align: { y: "min" as const } },
    })),
    lines: guyed
      ? uprights.flatMap(({ name, side }) =>
          ([["front", 1], ["rear", -1]] as const).map(([way, ahead]): Node<IAutoMovieModelLine> => ({
            id: `guy-${name}-${way}`,
            color: "#8b9096",
            radius: guy,
            from: { part: `upright-${name}`, align: { y: "max" } },
            to: {
              part: null,
              offset: {
                x: scaled(side * 0.5, quantity<Dimension>("guySpan")),
                y: guy,
                z: scaled(ahead * 0.5, quantity<Dimension>("guyDepth")),
              },
            },
          })))
      : [],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length,
        aperture: diameter,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
