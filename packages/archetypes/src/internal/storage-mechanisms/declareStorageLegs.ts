import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IStorageCase } from "./IStorageCase";
import type { IStorageParts } from "./IStorageParts";

type Dimension = AutoMovieArchetypeStorage.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** Each leg's corner of the footprint. */
const LEGS = [
  ["leg-1", 1, "max", 1, "max"],
  ["leg-2", -1, "min", 1, "max"],
  ["leg-3", 1, "max", -1, "min"],
  ["leg-4", -1, "min", -1, "min"],
] as const;

/** Four square legs under the corners of a case. */
export function declareStorageLegs({
  colors,
  finish,
}: IStorageCase): IStorageParts {
  const across = quantity<Dimension>("legWidth");
  const names: readonly string[] = LEGS.map(([leg]) => leg);
  return {
    parts: LEGS.map(
      ([leg]): Node<IAutoMovieModelElement> => ({
        id: leg,
        shape: {
          type: "box",
          width: across,
          height: quantity<Dimension>("legs"),
          depth: across,
        },
        color: colors.case,
        ...finish,
      }),
    ),
    fits: [],
    connections: LEGS.map(
      ([leg, sx, x, sz, z]): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: {
            x: scaled(scaled<never>(0.5, sx), quantity<Dimension>("width")),
            z: scaled(scaled<never>(0.5, sz), quantity<Dimension>("depth")),
          },
        },
        child: { part: leg, align: { x, y: "min", z } },
      }),
    ),
    joints: [],
    sites: [],
    repeats: [],
    relations: [{ type: "apart", things: names, from: names }],
  };
}
