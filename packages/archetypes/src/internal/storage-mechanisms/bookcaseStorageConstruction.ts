import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { STORAGE_CONSTRUCTION_ESTIMATES } from "./STORAGE_CONSTRUCTION_ESTIMATES";
import { STORAGE_CONSTRUCTION_LAMINATE as LAMINATE } from "./STORAGE_CONSTRUCTION_LAMINATE";
import { STORAGE_CONSTRUCTION_SHELVES } from "./STORAGE_CONSTRUCTION_SHELVES";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import type { StorageConstructionDrawn } from "./StorageConstructionDrawn";
import { facesStorageConstruction } from "./facesStorageConstruction";
import { rectangleStorageConstruction } from "./rectangleStorageConstruction";

/**
 * An open bookcase: sides, roof and back round a hollow, a plinth at its
 * foot, and its shelves at even steps of its height, numbered from the
 * bottom, each a `stack-top`.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function bookcaseStorageConstruction(
  builder: StorageConstructionBuilder,
  d: StorageConstructionDrawn,
): void {
  const t: number = STORAGE_CONSTRUCTION_ESTIMATES.panel;
  const plinth: number = STORAGE_CONSTRUCTION_ESTIMATES.plinth;
  const width: number = d.width!;
  const height: number = d.height!;
  const depth: number = d.depth!;
  const inner: number = width - 2 * t;
  const shelfDepth: number = depth - t;
  const z: number = t / 2;
  for (const [id, x] of [
    ["side-left", width / 2 - t / 2],
    ["side-right", -width / 2 + t / 2],
  ] as const)
    builder.box(
      id,
      AutoMovieCoreVector3.create(t, height, depth),
      AutoMovieCoreVector3.create(x, height / 2, 0),
      {
        color: LAMINATE,
      },
    );
  builder.box(
    "back",
    AutoMovieCoreVector3.create(inner, height, t),
    AutoMovieCoreVector3.create(0, height / 2, -depth / 2 + t / 2),
    { color: LAMINATE },
  );
  builder.box(
    "plinth",
    AutoMovieCoreVector3.create(inner, plinth, shelfDepth),
    AutoMovieCoreVector3.create(0, plinth / 2, z),
    {
      color: LAMINATE,
    },
  );
  builder.box(
    "roof",
    AutoMovieCoreVector3.create(inner, t, shelfDepth),
    AutoMovieCoreVector3.create(0, height - t / 2, z),
    {
      color: LAMINATE,
    },
  );
  for (let k: number = 1; k <= STORAGE_CONSTRUCTION_SHELVES; k++) {
    const y: number = (height * k) / (STORAGE_CONSTRUCTION_SHELVES + 1);
    builder.box(
      `shelf-${k}`,
      AutoMovieCoreVector3.create(inner, t, shelfDepth),
      AutoMovieCoreVector3.create(0, y - t / 2, z),
      {
        color: LAMINATE,
      },
    );
    builder.affordance({
      id: `shelf${k}`,
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieCoreVector3.create(0, y, z),
      ),
      extent: rectangleStorageConstruction(inner, shelfDepth),
    });
  }
  facesStorageConstruction(builder, width, height, depth);
}
