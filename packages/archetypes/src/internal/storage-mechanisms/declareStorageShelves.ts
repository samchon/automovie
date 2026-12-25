import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IStorageCase } from "./IStorageCase";
import type { IStorageParts } from "./IStorageParts";

type Dimension = AutoMovieArchetypeStorage.Dimension;

/**
 * Shelves from side to side before the back of a case: one for hats at its own
 * height, or as many as are asked for in equal bays under the roof. On a base
 * board the lowest of them lies on it, since that board has no bottom over it.
 */
export function declareStorageShelves(
  { inner, deep, floor, colors, finish }: IStorageCase,
  shelves: number | "hat",
  count: number,
): IStorageParts {
  const panel = quantity<Dimension>("panel");
  const hat: boolean = shelves === "hat";
  if (!hat && count === 0)
    return {
      parts: [],
      fits: [],
      connections: [],
      joints: [],
      sites: [],
      repeats: [],
      relations: [],
    };
  const raised: boolean = floor.part === "plinth";
  return {
    parts: [
      {
        id: "shelf",
        shape: {
          type: "box",
          width: inner,
          height: panel,
          depth: difference(deep, panel),
        },
        color: colors.case,
        ...finish,
      },
    ],
    fits: [],
    connections: [
      hat
        ? {
            parent: {
              part: "back",
              align: { y: "min", z: "max" },
              offset: { y: quantity<Dimension>("shelfHeight") },
            },
            child: { part: "shelf", align: { y: "max", z: "min" } },
          }
        : {
            parent: { part: null },
            child: {
              part: "shelf",
              align: raised ? { y: "min", z: "min" } : { z: "min" },
            },
          },
    ],
    joints: [],
    sites: hat
      ? touching([
          {
            id: "shelf1",
            outline: "face",
            at: { part: "shelf", align: { y: "max" } },
          },
        ])
      : [],
    repeats: hat
      ? []
      : [
          {
            parts: ["shelf"],
            // From the lowest board's top to the roof.
            at: { part: floor.part, align: { y: "max", z: "min" } },
            course: {
              type: "line",
              along: "y",
              align: "min",
              length: difference<Dimension>(
                quantity("height"),
                sum(floor.height, panel),
              ),
              space: raised ? "start" : "evenly",
            },
            count,
            first: 1,
            sites: touching([
              {
                id: "shelf",
                outline: "face",
                at: { part: "shelf", align: { y: "max" } },
              },
            ]),
          },
        ],
    relations: [],
  };
}
