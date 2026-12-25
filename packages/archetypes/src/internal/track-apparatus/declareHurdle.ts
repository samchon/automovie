import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { TRACK_COLORS } from "./TRACK_COLORS";

/**
 * Two feet that reach toward the runner, an upright at the far end of each, the
 * top bar and a cross bar between them, and a counterweight that slides on each
 * foot.
 *
 * @reference World Athletics Competition and Technical Rules, 2020 edition,
 * https://athletics.lv/file/download/61151, Technical Rules 22.1 and 22.2: the
 * feet stand on the side of the athlete's approach, the uprights at the extreme
 * end of each base, and the counterweights can be set for each height.
 */
export function declareHurdle(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeHurdle.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...TRACK_COLORS.hurdle, ...params.colors };
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const post = quantity<Dimension>("postThickness");
  const barHeight = quantity<Dimension>("barHeight");
  const barDepth = quantity<Dimension>("barDepth");
  const edge = quantity<Dimension>("barEdge");
  const railHeight = quantity<Dimension>("railHeight");
  const setback = quantity<Dimension>("weightSetback");
  // Each upright's middle stands half its thickness inside the bar's end.
  const across = scaled(0.5, difference(width, post));
  const within = difference(scaled(0.5, width), post);
  const sides = [
    { name: "left", x: scaled(-1, across) },
    { name: "right", x: across },
  ] as const;
  const front = scaled(0.5, barDepth);
  const top = scaled(0.5, barHeight);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hurdle",
    name: "hurdle",
    draw,
    parts: [
      ...sides.flatMap(({ name, x }): Node<IAutoMovieModelElement>[] => [
        {
          id: `${name}Foot`,
          color: colors.foot,
          shape: { type: "box", width: post, height: post, depth: quantity<Dimension>("footLength") },
        },
        {
          id: `${name}Upright`,
          color: colors.upright,
          shape: {
            type: "strut",
            radius: scaled(0.5, post),
            from: { part: null, offset: { x, y: post } },
            to: { part: null, offset: { x, y: difference(height, barHeight) } },
          },
        },
        {
          id: `${name}Weight`,
          color: colors.weight,
          mass: quantity<Dimension>("weight"),
          surface: "steel",
          shape: {
            type: "box",
            width: post,
            height: quantity<Dimension>("weightHeight"),
            depth: quantity<Dimension>("weightLength"),
          },
        },
      ]),
      {
        id: "crossRail",
        color: colors.upright,
        shape: {
          type: "strut",
          radius: scaled(0.5, post),
          from: { part: null, offset: { x: scaled(-1, within), y: railHeight } },
          to: { part: null, offset: { x: within, y: railHeight } },
        },
      },
      {
        // Its outline lies across the bar, the two top edges cut round.
        id: "bar",
        color: colors.bar,
        density: params.barDensity,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, front), y: scaled(-1, top) },
            { x: front, y: scaled(-1, top) },
            { x: front, y: difference(top, edge) },
            { x: difference(front, edge), y: top },
            { x: difference(edge, front), y: top },
            { x: scaled(-1, front), y: difference(top, edge) },
          ],
          depth: width,
        },
      },
    ],
    connections: [
      ...sides.flatMap(({ name, x }): Node<IAutoMovieModelConnection>[] => [
        {
          parent: { part: null, offset: { x, z: scaled(0.5, post) } },
          child: { part: `${name}Foot`, align: { y: "min", z: "max" } },
        },
        {
          parent: { part: null, offset: { x, y: post, z: scaled(-1, setback) } },
          child: { part: `${name}Weight`, align: { y: "min" } },
        },
      ]),
      {
        parent: { part: null, offset: { y: height }, turn: { y: -90 } },
        child: { part: "bar", align: { y: "max" } },
      },
    ],
    // A weight slides from its upright to the runner's end of its foot.
    joints: sides.map(
      ({ name }): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: `${name}Weight`,
        kind: "slider",
        at: {
          part: `${name}Weight`,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: {
          point: { part: `${name}Weight`, align: { z: "min" } },
          plane: {
            part: `${name}Foot`,
            align: { z: "min" },
            axes: "model",
            facing: { out: { x: 0, y: 0, z: -1 } },
          },
        },
        reverse: difference(
          setback,
          scaled(0.5, sum(quantity<Dimension>("weightLength"), post)),
        ),
        carries: [`${name}Weight`],
        rides: null,
      }),
    ),
    relations: [
      { type: "apart", things: ["crossRail"], from: ["bar"] },
      { type: "above", things: ["crossRail"] },
      ...sides.flatMap(
        ({ name }): Node<IAutoMovieModelRelation<Affordance>>[] => [
          { type: "on", things: [`${name}Weight`], of: `${name}Foot` },
          { type: "apart", things: [`${name}Weight`], from: [`${name}Upright`] },
        ],
      ),
    ],
    sites: touching([
      {
        id: "top",
        at: {
          part: "bar",
          align: { x: "min", y: "max" },
          axes: "model",
          offset: { z: edge },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length: width,
      },
      {
        id: "bar",
        symmetry: "half",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: barDepth,
        length: width,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "metal" },
  };
}
type Dimension = AutoMovieArchetypeHurdle.Dimension;
type Affordance = AutoMovieArchetypeHurdle.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
