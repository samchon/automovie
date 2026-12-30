import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { BarSleeveAffordance } from "./BarSleeveAffordance";
import type { BarSleeveDimension } from "./BarSleeveDimension";

/**
 * A sleeve at each end of a bar along `X`, turning on a bearing with the discs or
 * the loose plates on it.
 *
 * @param loaded Whether each sleeve carries a stack of discs of its own.
 * @param colors What the sleeves and the discs are colored.
 */
export function declareBarSleeves(
  loaded: boolean,
  colors: Readonly<Record<"sleeves" | "discs", string>>,
): {
  readonly parts: readonly Node<IAutoMovieModelElement>[];
  readonly fits: readonly Node<IAutoMovieModelFit>[];
  readonly connections: readonly Node<IAutoMovieModelConnection>[];
  readonly joints: readonly Node<IAutoMovieModelJoint<BarSleeveAffordance>>[];
  readonly sites: readonly Node<IAutoMovieModelSite<BarSleeveAffordance>>[];
} {
  const inner = scaled(0.5, quantity<Dimension>("between"));
  const shoulder = sum(inner, quantity<Dimension>("collar"));
  const stack = quantity<Dimension>("stack");
  const radius = scaled(0.5, quantity<Dimension>("sleeve"));
  const wall = {
    inner: radius,
    outer: scaled(0.5, quantity<Dimension>("disc")),
  } as const;
  const sides = [
    { name: "left", sleeve: "leftSleeveMount", spin: "spinLeft", side: 1 },
    { name: "right", sleeve: "rightSleeveMount", spin: "spinRight", side: -1 },
  ] as const;
  const discs = loaded ? sides : [];
  return {
    parts: [
      ...sides.map(({ name, side }): Node<IAutoMovieModelElement> => ({
        id: `sleeve-${name}`, color: colors.sleeves,
        shape: {
          type: "strut", radius,
          from: { part: null, offset: { x: scaled(side, inner) } },
          to: { part: null, offset: { x: scaled(scaled<never>(side, 0.5), quantity<Dimension>("length")) } },
        },
      })),
      ...discs.map(({ name }): Node<IAutoMovieModelElement> => ({
        id: `discs-${name}`, color: colors.discs, mass: quantity<Dimension>("load"),
        shape: { type: "tube", stations: [{ ...wall, y: 0 }, { ...wall, y: stack }] },
      })),
    ],
    // The sleeve goes through the bores of its discs.
    fits: discs.map(({ name }) => ({ parts: [`sleeve-${name}`, `discs-${name}`], depth: radius })),
    connections: discs.map(({ name, side }) => ({
      parent: { part: null, offset: { x: scaled(side, shoulder) }, turn: { z: scaled<Dimension>(-90, side) } },
      child: { part: `discs-${name}`, align: { y: "min" as const } },
    })),
    joints: sides.map((
      { name, spin, side },
    ): Node<IAutoMovieModelJoint<BarSleeveAffordance>> => ({
      id: spin, kind: "hinge", endless: true,
      at: {
        part: null, offset: { x: scaled(side, inner) },
        facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      radius,
      strength: FREE_AXLE,
      carries: [`sleeve-${name}`, ...(loaded ? [`discs-${name}`] : [])],
      rides: null,
    })),
    sites: sides.map((
      { sleeve, spin, side },
    ): Node<IAutoMovieModelSite<BarSleeveAffordance>> => ({
      id: sleeve,
      at: {
        part: null, offset: { x: scaled(side, loaded ? sum(shoulder, stack) : shoulder) },
        facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: -side } },
      },
      radius,
      rides: spin,
    })),
  };
}
type Dimension = BarSleeveDimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
