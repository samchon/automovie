import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { squareNet } from "../contact-surfaces/squareNet";
import { touching } from "../contact-surfaces/touching";
import { RACQUET_COLORS } from "./RACQUET_COLORS";

/**
 * A top on four legs, its net across the middle between two posts, each on an
 * arm clamped to the top's underside.
 */
export function declareTableTennisTable(
  params: Pick<AutoMovieArchetypeTableTennisTable.IParams, "id" | "location" | "colors">,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableTennisTable.Affordance,
  Dimension
> {
  const colors = { ...RACQUET_COLORS.tableTennisTable, ...params.colors };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const net = quantity<Dimension>("net");
  const overhang = quantity<Dimension>("overhang");
  const post = quantity<Dimension>("post");
  const clamp = quantity<Dimension>("clamp");
  const clampThickness = quantity<Dimension>("clampThickness");
  const top = quantity<Dimension>("top");
  const leg = quantity<Dimension>("leg");
  const inset = quantity<Dimension>("inset");
  // The posts' outer sides reach the overhang, and the net fills what is between.
  const outer = sum(scaled(0.5, width), overhang);
  const reach = difference(outer, scaled(2, post));
  const band = quantity<Dimension>("netBand");
  const hem = difference(net, band);
  const netThickness = quantity<Dimension>("netThickness");
  const netDensity = quantity<Dimension>("netDensity");
  const twine = quantity<Dimension>("twine");
  const underside = difference(height, top);
  const legs = [
    { name: "leg-left-near", x: "max", z: "min", side: 1, end: -1 },
    { name: "leg-left-far", x: "max", z: "max", side: 1, end: 1 },
    { name: "leg-right-near", x: "min", z: "min", side: -1, end: -1 },
    { name: "leg-right-far", x: "min", z: "max", side: -1, end: 1 },
  ] as const;
  const sides = [
    { name: "left", side: 1, edge: "max", inner: "min" },
    { name: "right", side: -1, edge: "min", inner: "max" },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tableTennisTable",
    name: "table tennis table",
    draw,
    parts: [
      {
        id: "top",
        color: colors.top,
        shape: { type: "box", width, height: top, depth: length },
      },
      {
        // An undrawn sheet that stops the ball and weighs behind the netting.
        id: "net",
        color: colors.net,
        opacity: 0,
        density: netDensity,
        shape: {
          type: "box",
          width: scaled(2, reach),
          height: hem,
          depth: netThickness,
        },
      },
      {
        id: "netMesh",
        color: colors.net,
        drawn: true,
        shape: squareNet<Dimension>({
          corners: [
            { x: scaled(-1, reach), y: 0 },
            { x: reach, y: 0 },
            { x: reach, y: hem },
            { x: scaled(-1, reach), y: hem },
          ],
          pitch: quantity<Dimension>("netMesh"),
          twine,
        }),
      },
      {
        id: "netBand",
        color: colors.band,
        density: netDensity,
        shape: {
          type: "box",
          width: scaled(2, reach),
          height: band,
          depth: netThickness,
        },
      },
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => {
        const x = scaled(side, difference(outer, post));
        return [
          {
            id: `post-${name}`,
            color: colors.stand,
            shape: {
              type: "strut",
              radius: post,
              from: {
                part: null,
                offset: { x, y: difference(underside, clampThickness) },
              },
              to: { part: null, offset: { x, y: sum(height, net) } },
            },
          },
          {
            id: `clamp-${name}`,
            color: colors.stand,
            shape: {
              type: "box",
              width: difference(sum(clamp, overhang), scaled(2, post)),
              height: clampThickness,
              depth: quantity<Dimension>("clampWidth"),
            },
          },
        ];
      }),
      ...legs.map(
        ({ name }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.stand,
          shape: { type: "box", width: leg, height: underside, depth: leg },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "top", align: { y: "max" } },
      },
      {
        parent: { part: "top", align: { y: "max" } },
        child: { part: "net", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "netMesh" },
      },
      {
        parent: { part: "net", align: { y: "max" } },
        child: { part: "netBand", align: { y: "min" } },
      },
      ...sides.map(
        ({ name, side, edge, inner }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: "top",
            align: { x: edge, y: "min" },
            offset: { x: scaled(-side, clamp) },
          },
          child: { part: `clamp-${name}`, align: { x: inner, y: "max" } },
        }),
      ),
      ...legs.map(
        ({ name, x, z, side, end }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: "top",
            align: { x, y: "min", z },
            offset: { x: scaled(-side, inset), z: scaled(-end, inset) },
          },
          child: { part: name, align: { y: "max" } },
        }),
      ),
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "top", align: { y: "max" } },
        width,
        depth: length,
      },
      { id: "net", at: { part: "netBand", align: { y: "max" } } },
      {
        id: "end",
        at: { part: "top", align: { y: "max", z: "min" } },
      },
      {
        id: "far",
        at: { part: "top", align: { y: "max", z: "max" } },
      },
    ]),
    relations: [
      { type: "on", things: legs.map(({ name }) => name), of: "top" },
      {
        type: "apart",
        things: legs.map(({ name }) => name),
        from: legs.map(({ name }) => name),
      },
      // An arm may pass between the legs or end outside them.
      {
        type: "apart",
        things: sides.map(({ name }) => `clamp-${name}`),
        from: legs.map(({ name }) => name),
      },
      {
        type: "apart",
        things: sides.map(({ name }) => `post-${name}`),
        from: ["top"],
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
type Dimension = AutoMovieArchetypeTableTennisTable.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
