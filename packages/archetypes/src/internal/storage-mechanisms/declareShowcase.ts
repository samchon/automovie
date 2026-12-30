import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SHOWCASE_COLORS } from "./SHOWCASE_COLORS";

type Dimension = AutoMovieArchetypeShowcase.Dimension;
type Id = AutoMovieArchetypeShowcase.Affordance;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** Each corner post: its part and the corner of the base it stands on. */
const POSTS = [
  ["post-1", "max", "max"],
  ["post-2", "min", "max"],
  ["post-3", "max", "min"],
  ["post-4", "min", "min"],
] as const;

/**
 * The two sliding panes. The one on `+X` runs behind the other as the customer
 * sees them, and each goes toward the other's side.
 */
const PANES = [
  {
    part: "door-left",
    joint: "leftDoor",
    grasp: "leftPull",
    sign: 1,
    edge: "max",
  },
  {
    part: "door-right",
    joint: "rightDoor",
    grasp: "rightPull",
    sign: -1,
    edge: "min",
  },
] as const;

/**
 * A case of glass on a closed base, with the customer on `+Z` and the clerk on
 * `-Z`: four posts carry the top, fixed glass closes the front and the ends,
 * shelves stand behind the front, and two panes slide past each other at the
 * back.
 */
export function declareShowcase(
  params: AutoMovieArchetypeShowcase.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<Id, Dimension> {
  const colors = { ...SHOWCASE_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const depth = quantity<Dimension>("depth");
  const base = quantity<Dimension>("base");
  const post = quantity<Dimension>("post");
  const glass = quantity<Dimension>("glass");
  const slotWidth = quantity<Dimension>("slotWidth");
  const slotHeight = quantity<Dimension>("slotHeight");
  const shelves: number = params.shelves ?? 2;
  const tall: Value = difference(
    difference(quantity<Dimension>("height"), base),
    glass,
  );
  const clear: Value = difference(length, scaled(2, post));
  const pane: Value = scaled(0.5, sum(clear, quantity<Dimension>("overlap")));
  const slide: Value = scaled(
    0.5,
    difference(clear, quantity<Dimension>("overlap")),
  );
  /** Middle of the finger slot from the pane's middle. */
  const slot: Value = difference(
    scaled(0.5, pane),
    sum(quantity<Dimension>("slotInset"), scaled(0.5, slotWidth)),
  );
  const sheet = (
    id: string,
    width: Value,
    height: Value,
    deep: Value,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: { type: "box", width, height, depth: deep },
    color: colors.glass,
    surface: "glass",
    density: MATERIAL_DENSITIES.glass,
  });
  const rectangle = (
    x: Value,
    across: Value,
    high: Value,
  ): Readonly<Record<"x" | "y", Value>>[] => {
    const half = { x: scaled(0.5, across), y: scaled(0.5, high) };
    return [
      { x: difference(x, half.x), y: scaled(-1, half.y) },
      { x: sum(x, half.x), y: scaled(-1, half.y) },
      { x: sum(x, half.x), y: half.y },
      { x: difference(x, half.x), y: half.y },
    ];
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "showcase",
    name: "glass showcase",
    draw,
    parts: [
      {
        id: "base",
        shape: { type: "box", width: length, height: base, depth },
        color: colors.base,
        surface: "wood",
        density: MATERIAL_DENSITIES.birch,
      },
      ...POSTS.map(
        ([id]): Node<IAutoMovieModelElement> => ({
          id,
          shape: { type: "box", width: post, height: tall, depth: post },
          color: colors.frame,
          surface: "aluminium",
          density: MATERIAL_DENSITIES.aluminium,
        }),
      ),
      sheet("top", length, glass, depth),
      sheet("front", clear, tall, glass),
      sheet("end-left", glass, tall, difference(depth, scaled(2, post))),
      sheet("end-right", glass, tall, difference(depth, scaled(2, post))),
      ...PANES.map(
        ({ part, sign }): Node<IAutoMovieModelElement> => ({
          id: part,
          shape: {
            type: "extrusion",
            depth: glass,
            outer: rectangle(0, pane, tall),
            holes: [rectangle(scaled(sign, slot), slotWidth, slotHeight)],
          },
          color: colors.glass,
          surface: "glass",
          density: MATERIAL_DENSITIES.glass,
        }),
      ),
    ],
    groups: [{
      index: "shelf",
      count: { name: "shelves", value: shelves, least: 0, most: MOST_COPIES, reason: "A case can show goods on its base." },
      atFirst: {
        parts: [sheet("shelf", clear, glass, quantity<Dimension>("shelfDepth"))],
        connections: [{
          parent: { part: null },
          child: { part: "shelf", align: { z: "max" } },
        }],
        repeats: [{
          parts: ["shelf"],
          at: { part: "front", align: { y: "min", z: "min" } },
          course: { type: "line", along: "y", align: "min", length: tall, space: "evenly" },
          count: { dimension: "{shelf.count}" },
          first: 1,
          sites: touching([{
            id: "shelf",
            outline: "face",
            at: { part: "shelf", align: { y: "max" } },
          }]),
        }],
        relations: [{
          type: "apart",
          things: ["shelf"],
          from: ["front", "door-left", "door-right"],
        }],
      },
    }],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...POSTS.map(
        ([part, x, z]): Node<IAutoMovieModelConnection> => ({
          parent: { part: "base", align: { x, y: "max", z } },
          child: { part, align: { x, y: "min", z } },
        }),
      ),
      {
        parent: { part: "base", align: { y: "max" }, offset: { y: tall } },
        child: { part: "top", align: { y: "min" } },
      },
      {
        parent: { part: "base", align: { y: "max", z: "max" } },
        child: { part: "front", align: { y: "min", z: "max" } },
      },
      ...(
        [
          ["end-left", "max"],
          ["end-right", "min"],
        ] as const
      ).map(
        ([part, x]): Node<IAutoMovieModelConnection> => ({
          parent: { part: "base", align: { x, y: "max" } },
          child: { part, align: { x, y: "min" } },
        }),
      ),
      ...PANES.map(
        ({ part, sign, edge }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: "base",
            align: { x: edge, y: "max", z: "min" },
            offset: {
              x: scaled(-sign, post),
              z:
                sign === 1
                  ? 0
                  : sum(glass, quantity<Dimension>("trackGap")),
            },
          },
          child: { part, align: { x: edge, y: "min", z: "min" } },
        }),
      ),
    ],
    joints: PANES.map(
      ({ part, joint, sign }): Node<IAutoMovieModelJoint<Id>> => ({
        id: joint,
        kind: "slider",
        at: {
          part,
          align: { z: "min" },
          offset: { x: scaled(sign, slot) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -sign, y: 0, z: 0 } },
        },
        travel: slide,
        carries: [part],
        rides: null,
      }),
    ),
    sites: touching([
      {
        id: "top",
        at: { part: "top", align: { y: "max" } },
        width: length,
        depth,
      },
      {
        id: "edge",
        at: { part: "top", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "inside",
        at: { part: "base", align: { y: "max" } },
        width: clear,
        depth: difference(depth, scaled(2, post)),
      },
      ...PANES.map(
        ({ part, grasp, sign }): Node<IAutoMovieModelSite<Id>> => ({
          id: grasp,
          symmetry: "none",
          at: {
            part,
            align: { z: "min" },
            offset: { x: scaled(sign, slot) },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: glass,
          length: slotHeight,
        }),
      ),
    ]),
    relations: [
      { type: "apart", things: ["door-left"], from: ["door-right"] },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "glass",
    },
  };
}
