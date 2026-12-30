import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { saggingBar } from "../rig-ties/saggingBar";
import type { IParallelBarsForm } from "./IParallelBarsForm";
import { SUSPENDED_COLORS } from "./SUSPENDED_COLORS";

/**
 * Two level bars side by side, each on two uprights that stand on a girder.
 *
 * The two girders are joined at both ends to one frame, or have a foot outward
 * under each upright, which leaves the way in open.
 *
 * Rails with a sag give between their posts, each as far as its own channel says.
 */
export function declareParallelBars(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeParallelBars.IParams,
  form: IParallelBarsForm,
  sags: boolean,
): IAutoMovieModelDeclaration<AutoMovieArchetypeParallelBars.Affordance, Dimension> {
  const colors = { ...SUSPENDED_COLORS.parallelBars, ...params.colors };
  const height = quantity<Dimension>("height");
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const spacing = quantity<Dimension>("spacing");
  const posts = quantity<Dimension>("posts");
  const girder = quantity<Dimension>("girder");
  const sides = [
    { name: "left", bar: "barLeft", site: "leftGrip", side: 1 },
    { name: "right", bar: "barRight", site: "rightGrip", side: -1 },
  ] as const;
  const ends = [
    { name: "front", ahead: 1 },
    { name: "back", ahead: -1 },
  ] as const;
  const give = sags
    ? sides.map(({ name, bar }) => saggingBar<Dimension>({
        part: `bar-${name}`,
        name: bar,
        start: scaled(0.5, difference(length, posts)),
        span: posts,
        sag: quantity<Dimension>("sag"),
        // An oval has the model's X as its own.
        ...(form.oval && { about: { x: 1, y: 0, z: 0 } }),
      }))
    : null;
  const across = scaled(0.5, diameter);
  const along = scaled(0.5, quantity<Dimension>("rise"));
  const under = scaled(-0.5, quantity<Dimension>("rise"));
  return {
    type: "model", location: params.location, id: params.id ?? "parallelBars",
    name: form.name,
    draw,
    ...(give && {
      bends: give.map(({ bend }) => bend),
      rig: { channels: give.flatMap(({ channels }) => channels) },
    }),
    parts: [
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => {
        const x = scaled(scaled<Dimension>(side, 0.5), spacing);
        return [
          {
            id: `bar-${name}`,
            color: colors.bars,
            shape: {
              ...(form.oval ? { type: "oval" as const, across, along } :
                { type: "strut" as const, radius: across }),
              from: { part: null, offset: { x, y: height, z: scaled(-0.5, length) } },
              to: { part: null, offset: { x, y: height, z: scaled(0.5, length) } },
            },
          },
          {
            id: `girder-${name}`,
            color: colors.frame,
            shape: { type: "box", width: girder, height: girder, depth: sum(posts, scaled(2, girder)) },
          },
          ...ends.map(({ name: end, ahead }): Node<IAutoMovieModelElement> => ({
            id: `upright-${name}-${end}`,
            color: colors.frame,
            shape: {
              type: "strut",
              radius: quantity<Dimension>("upright"),
              from: { part: null, offset: { x, y: girder, z: scaled(scaled<Dimension>(ahead, 0.5), posts) } },
              to: {
                part: `bar-${name}`,
                axes: "model",
                offset: { y: under, z: scaled(scaled<Dimension>(ahead, 0.5), posts) },
              },
            },
          })),
          ...(form.feet
            ? ends.map(({ name: end }): Node<IAutoMovieModelElement> => ({
                id: `foot-${name}-${end}`,
                color: colors.frame,
                shape: { type: "box", width: quantity<Dimension>("foot"), height: girder, depth: girder },
              }))
            : []),
        ];
      }),
      ...(form.feet
        ? []
        : ends.map(({ name }): Node<IAutoMovieModelElement> => ({
            id: `crossbar-${name}`,
            color: colors.frame,
            shape: { type: "box", width: difference(spacing, girder), height: girder, depth: girder },
          }))),
    ],
    connections: [
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelConnection>[] => [
        {
          parent: { part: null, offset: { x: scaled(scaled<Dimension>(side, 0.5), spacing) } },
          child: { part: `girder-${name}`, align: { y: "min" } },
        },
        ...(form.feet
          ? ends.map(({ name: end, ahead }): Node<IAutoMovieModelConnection> => ({
              parent: {
                part: `girder-${name}`,
                align: { x: side > 0 ? "max" : "min", y: "min" },
                offset: { z: scaled(scaled<Dimension>(ahead, 0.5), posts) },
              },
              child: { part: `foot-${name}-${end}`, align: { x: side > 0 ? "min" : "max", y: "min" } },
            }))
          : []),
      ]),
      ...(form.feet
        ? []
        : ends.map(({ name, ahead }): Node<IAutoMovieModelConnection> => ({
            parent: { part: null, offset: { z: scaled(scaled<Dimension>(ahead, 0.5), sum(posts, girder)) } },
            child: { part: `crossbar-${name}`, align: { y: "min" } },
          }))),
    ],
    sites: touching(sides.map(({ name, site }) => ({
      id: site,
      symmetry: form.oval ? "half" : "round",
      at: {
        part: `bar-${name}`,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      length,
      aperture: diameter,
    }))),
    relations: [
      { type: "apart", things: ["bar-left"], from: ["bar-right"] },
      { type: "apart", things: ["girder-left"], from: ["girder-right"] },
      ...sides.flatMap(({ name }) => [
        { type: "on", things: ends.map(({ name: end }) => `upright-${name}-${end}`), of: `girder-${name}` },
        { type: "apart", things: [`upright-${name}-front`], from: [`upright-${name}-back`] },
        { type: "apart", things: [`bar-${name}`], from: [`girder-${name}`] },
      ] as const),
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: form.acoustic,
    },
  };
}
type Dimension = AutoMovieArchetypeParallelBars.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
