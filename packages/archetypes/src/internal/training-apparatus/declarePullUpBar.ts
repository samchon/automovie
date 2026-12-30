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
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import { PULL_UP_BAR_NAMES } from "./PULL_UP_BAR_NAMES";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * A round bar along X, level between two uprights.
 *
 * Its length is the room between them, and it runs on into each as far as the
 * upright's axis.
 *
 * Each upright stands on a floor plate. With guys, two cables hold the head of
 * each to anchors in the floor, one ahead of the bar and one behind.
 *
 * A bar with a sag gives between its uprights as far as its channel says.
 */
export function declarePullUpBar(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePullUpBar.IParams,
  guyed: boolean,
  sags: boolean,
): IAutoMovieModelDeclaration<AutoMovieArchetypePullUpBar.Affordance, Dimension> {
  const colors = { ...TRAINING_COLORS.pullUpBar, ...params.colors };
  const height = quantity<Dimension>("height");
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const upright = quantity<Dimension>("upright");
  const plate = quantity<Dimension>("plate");
  const plateThickness = quantity<Dimension>("plateThickness");
  const guy = scaled(0.5, quantity<Dimension>("guyDiameter"));
  const radius = scaled(0.5, diameter);
  const uprights = [
    { name: "left", side: 1, end: "y-max" },
    { name: "right", side: -1, end: "y-min" },
  ] as const;
  /** On an upright's axis, one radius outside the length between the two. */
  const axis = (
    side: 1 | -1,
    y: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x: scaled(scaled<Dimension>(side, 0.5), length), y },
    reach: { x: scaled(side, upright) },
  });
  const give = sags
    ? saggingBar<Dimension>({
        part: "bar",
        span: sum(length, scaled(2, upright)),
        sag: quantity<Dimension>("sag"),
      })
    : null;
  return {
    type: "model", location: params.location, id: params.id ?? "pullUpBar",
    name: PULL_UP_BAR_NAMES[params.kind ?? "gym"],
    draw,
    parts: [
      {
        id: "bar",
        color: colors.bar,
        shape: {
          type: "strut",
          radius,
          from: axis(-1, height),
          to: axis(1, height),
        },
      },
      ...uprights.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => [
        {
          id: `upright-${name}`,
          color: colors.frame,
          shape: {
            type: "strut",
            radius: upright,
            from: axis(side, plateThickness),
            to: axis(side, sum(height, radius)),
          },
        },
        {
          id: `plate-${name}`,
          color: colors.frame,
          shape: { type: "box", width: plate, height: plateThickness, depth: plate },
        },
      ]),
    ],
    // The bar ends in the uprights' axes.
    fits: [{ parts: ["bar", ...uprights.map(({ name }) => `upright-${name}`)], depth: upright }],
    connections: uprights.map(({ name, side }) => ({
      parent: axis(side, 0),
      child: { part: `plate-${name}`, align: { y: "min" as const } },
    })),
    ...(give && { bends: [give.bend], rig: { channels: give.channels } }),
    lines: guyed
      ? uprights.flatMap(({ name, side }) =>
          ([["front", 1], ["rear", -1]] as const).map((
            [way, ahead],
          ): Node<IAutoMovieModelLine> => ({
            id: `guy-${name}-${way}`,
            color: colors.guys,
            radius: guy,
            from: { part: `upright-${name}`, align: { y: "max" } },
            to: {
              part: null,
              offset: {
                x: scaled(scaled<Dimension>(side, 0.5), quantity<Dimension>("guySpan")),
                y: guy,
                z: scaled(scaled<Dimension>(ahead, 0.5), quantity<Dimension>("guyDepth")),
              },
            },
          })))
      : [],
    sites: touching([
      {
        id: "bar",
        symmetry: "round",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length,
        aperture: diameter,
      },
    ]),
    // Each post carries the full thickness of the bar's end; a sagging bar splits into sections
    // whose ends sit inside the uprights via fits above.
    relations: sags
      ? []
      : uprights.map(({ name, end }) => ({ type: "inside", things: [{ part: "bar", end }], of: `upright-${name}` } as const)),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
type Dimension = AutoMovieArchetypePullUpBar.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
