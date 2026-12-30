import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { LOAD_COLORS } from "./LOAD_COLORS";

/**
 * Two bored uprights on feet, tied behind, each with a hook toward the lifter at
 * `-Z` and, when asked for, a safety arm below it.
 */
export function declareRack(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeRack.IParams,
  pins: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...LOAD_COLORS.rack, ...params.colors };
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const rest = quantity<Dimension>("rest");
  const post = quantity<Dimension>("post");
  const hook = quantity<Dimension>("hook");
  const lip = quantity<Dimension>("lip");
  const bar = scaled(0.5, quantity<Dimension>("barDiameter"));
  const bore = scaled(0.5, quantity<Dimension>("hole"));
  const safetyHeight = quantity<Dimension>("safetyHeight");
  const safetyReach = quantity<Dimension>("safetyReach");
  const sides = [
    { name: "left", side: 0.5 },
    { name: "right", side: -0.5 },
  ] as const;
  const feet = [
    { end: "front", side: -0.5 },
    { end: "rear", side: 0.5 },
  ] as const;
  const half = scaled(0.5, post);
  /** A hook hangs from the hole behind the middle of its plate. */
  type Scope = Dimension | IAutoMovieCountedGroup.Index<"pin">;
  const pin = { dimension: "{pin}" } as const;
  const holes = [[{
    center: {
      x: 0,
      y: difference<Scope>(
        sum<Scope>(quantity<Dimension>("lowest"), scaled<Scope>(pin, quantity<Dimension>("pitch"))),
        sum(bar, scaled(0.5, lip)),
      ),
    },
    radii: { x: bore, y: bore },
    from: 0,
    to: 360,
  }]];
  const seat = (slides: boolean) => touching([{
    id: "rest",
    at: {
      part: null,
      offset: { y: rest, z: scaled(-0.5, post) },
      reach: { z: scaled(-0.5, hook) },
    },
    ...(slides ? { rides: "pin" as const } : {}),
    width,
    depth: hook,
  }]);
  const count = { name: "pins", value: pins, least: 1, reason: "The hooks hang in a hole." };

  return {
    type: "model", location: params.location, id: params.id ?? "rack",
    name: "squat rack",
    draw,
    parts: [
      ...sides.flatMap(({ name }): Node<IAutoMovieModelElement>[] => [
        {
          id: `upright-${name}`,
          color: colors.frame,
          shape: {
            type: "extrusion",
            outer: [
              { x: scaled(-0.5, post), y: 0 },
              { x: half, y: 0 },
              { x: half, y: height },
              { x: scaled(-0.5, post), y: height },
            ],
            depth: post,
          },
        },
        {
          id: `hook-${name}`,
          color: colors.metal,
          shape: { type: "box", width: post, height: lip, depth: hook },
        },
        ...feet.map(({ end }): Node<IAutoMovieModelElement> => ({
          id: `foot-${end}-${name}`,
          color: colors.frame,
          shape: { type: "box", width: post, height: post, depth: quantity<Dimension>(end) },
        })),
        ...(params.safety === undefined
          ? []
          : [{
              id: `safety-${name}`,
              color: colors.metal,
              shape: {
                type: "box" as const,
                width: post, height: quantity<Dimension>("safetyThickness"), depth: safetyReach,
              },
            }]),
      ]),
      {
        id: "tie",
        color: colors.frame,
        shape: { type: "box", width: difference(width, post), height: post, depth: post },
      },
    ],
    connections: [
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelConnection>[] => [
        {
          parent: { part: null, offset: { x: scaled(side, width) } },
          child: { part: `upright-${name}`, align: { y: "min" } },
        },
        {
          parent: {
            part: `upright-${name}`,
            align: { y: "min", z: "min" },
            offset: { y: rest },
            reach: { y: scaled(-1, bar) },
          },
          child: { part: `hook-${name}`, align: { y: "max", z: "max" } },
        },
        ...feet.map(({ end }): Node<IAutoMovieModelConnection> => ({
          parent: { part: `upright-${name}`, align: { y: "min", z: end === "front" ? "min" : "max" } },
          child: { part: `foot-${end}-${name}`, align: { y: "min", z: end === "front" ? "max" : "min" } },
        })),
        ...(params.safety === undefined
          ? []
          : [{
              parent: {
                part: `upright-${name}`,
                align: { y: "min" as const, z: "min" as const },
                offset: { y: safetyHeight },
              },
              child: { part: `safety-${name}`, align: { y: "max" as const, z: "max" as const } },
            }]),
      ]),
      {
        parent: { part: null, offset: { z: sum(half, quantity<Dimension>("rear")) } },
        child: { part: "tie", align: { y: "min", z: "max" } },
      },
    ],
    groups: [{
      index: "pin", count,
      each: { holes: { "upright-left": holes, "upright-right": holes } },
      atFirst: {
        groups: [{
          index: "travel", count, extra: -1,
          empty: { sites: seat(false) },
          atFirst: {
            sites: seat(true),
            joints: [{
              id: "pin",
              kind: "slider",
              at: {
                part: null,
                offset: { y: rest, z: scaled(-0.5, post) },
                facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
              },
              travel: difference(quantity<Dimension>("highest"), rest),
              reverse: difference(rest, quantity<Dimension>("lowest")),
              carries: ["hook-left", "hook-right"],
              rides: null,
            }],
          },
        }],
      },
    }],
    relations: [
      { type: "above", things: ["hook-left", "hook-right"] },
    ],
    sites: touching([
      ...(params.safety === undefined
        ? []
        : [{
            id: "safety",
            at: {
              part: null,
              offset: { y: safetyHeight, z: scaled(-0.5, post) },
              reach: { z: scaled(-0.5, safetyReach) },
            },
            width,
            depth: safetyReach,
          } satisfies Node<IAutoMovieModelSite<Affordance>>]),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
type Affordance = AutoMovieArchetypeRack.Affordance;
type Dimension = AutoMovieArchetypeRack.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
