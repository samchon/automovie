import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { STORAGE_CONSTRUCTION_STEEL } from "./STORAGE_CONSTRUCTION_STEEL";

import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import type { StorageConstructionDrawn } from "./StorageConstructionDrawn";
import { STORAGE_CONSTRUCTION_ESTIMATES } from "./STORAGE_CONSTRUCTION_ESTIMATES";
import { STORAGE_CONSTRUCTION_LOCKER_SHELF } from "./STORAGE_CONSTRUCTION_LOCKER_SHELF";
import { rectangleStorageConstruction } from "./rectangleStorageConstruction";
import { facesStorageConstruction } from "./facesStorageConstruction";

/**
 * A single-tier steel locker on its legs: a hollow body of back, sides, roof
 * and bottom with its hat shelf, closed by a door hung on its `-X` edge.
 *
 * `door` is the door's hinge; it states no travel, since no source read gives
 * a locker door's opening, so the door stays shut. `shelf1` is the hat shelf,
 * a `stack-top` 48 in above the locker's bottom. No handle is declared, since
 * no source read places the recessed handle.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function lockerStorageConstruction(builder: StorageConstructionBuilder, d: StorageConstructionDrawn): void {
  const t: number = STORAGE_CONSTRUCTION_ESTIMATES.panel;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const legs: number = d.legs!;
  const top: number = legs + d.height!;
  const mid: number = (top + legs) / 2;
  const body: number = depth - t;
  const back: number = -depth / 2;
  for (const [id, sx, sz] of [
    ["leg-1", 1, 1],
    ["leg-2", -1, 1],
    ["leg-3", 1, -1],
    ["leg-4", -1, -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(0.03, legs, 0.03),
      AutoMovieEngineVector3.create(
        sx * (width / 2 - 0.015),
        legs / 2,
        sz * (depth / 2 - 0.015),
      ),
      { color: STORAGE_CONSTRUCTION_STEEL, surface: "steel" },
    );
  for (const [id, x] of [
    ["side-left", width / 2 - t / 2],
    ["side-right", -width / 2 + t / 2],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(t, top - legs, body),
      AutoMovieEngineVector3.create(x, mid, back + body / 2),
      {
        color: STORAGE_CONSTRUCTION_STEEL,
        surface: "steel",
      },
    );
  builder.box(
    "back",
    AutoMovieEngineVector3.create(width - 2 * t, top - legs, t),
    AutoMovieEngineVector3.create(0, mid, back + t / 2),
    { color: STORAGE_CONSTRUCTION_STEEL, surface: "steel" },
  );
  for (const [id, y] of [
    ["bottom", legs + t / 2],
    ["roof", top - t / 2],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(width - 2 * t, t, body - t),
      AutoMovieEngineVector3.create(0, y, back + t + (body - t) / 2),
      { color: STORAGE_CONSTRUCTION_STEEL, surface: "steel" },
    );
  const shelf: number = legs + STORAGE_CONSTRUCTION_LOCKER_SHELF;
  const inside: number = back + t + (body - t) / 2;
  builder.box(
    "shelf",
    AutoMovieEngineVector3.create(width - 2 * t, t, body - t),
    AutoMovieEngineVector3.create(0, shelf - t / 2, inside),
    { color: STORAGE_CONSTRUCTION_STEEL, surface: "steel" },
  );
  builder.affordance({
    id: "shelf1",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, shelf, inside),
    ),
    extent: rectangleStorageConstruction(width - 2 * t, body - t),
  });
  const face: number = back + depth;
  builder.box(
    "door",
    AutoMovieEngineVector3.create(width, top - legs, t),
    AutoMovieEngineVector3.create(0, mid, face - t / 2),
    {
      color: "#a3acb4",
      surface: "steel",
    },
  );
  builder.affordance({
    id: "door",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-width / 2, mid, face),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    parts: ["door"],
  });
  facesStorageConstruction(builder, width, top, depth);
}
