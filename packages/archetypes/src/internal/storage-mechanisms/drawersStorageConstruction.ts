import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { STORAGE_CONSTRUCTION_DRAWERS } from "./STORAGE_CONSTRUCTION_DRAWERS";
import { STORAGE_CONSTRUCTION_ESTIMATES } from "./STORAGE_CONSTRUCTION_ESTIMATES";
import { STORAGE_CONSTRUCTION_FRONT } from "./STORAGE_CONSTRUCTION_FRONT";
import { STORAGE_CONSTRUCTION_HARDWARE } from "./STORAGE_CONSTRUCTION_HARDWARE";
import { STORAGE_CONSTRUCTION_WOOD } from "./STORAGE_CONSTRUCTION_WOOD";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import type { StorageConstructionDrawn } from "./StorageConstructionDrawn";
import { facesStorageConstruction } from "./facesStorageConstruction";

/**
 * A chest of drawers or a filing cabinet: a carcass box and a stack of
 * drawers, each a front, its pull where the cabinet has them, and a box
 * behind it on a slider that runs out along `+Z`, numbered from the bottom.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 * @param make The cabinet's drawer count, pulls and finish.
 */
export function drawersStorageConstruction(
  builder: StorageConstructionBuilder,
  d: StorageConstructionDrawn,
  make: (typeof STORAGE_CONSTRUCTION_DRAWERS)["chest"],
): void {
  const width: number = d.width!;
  const height: number = d.height!;
  const depth: number = d.depth!;
  const face: number = depth / 2;
  const count: number = make.count;
  builder.box(
    "carcass",
    AutoMovieEngineVector3.create(
      width,
      height,
      depth - STORAGE_CONSTRUCTION_ESTIMATES.panel,
    ),
    AutoMovieEngineVector3.create(
      0,
      height / 2,
      -STORAGE_CONSTRUCTION_ESTIMATES.panel / 2,
    ),
    { color: make.color, density: 0.3 },
  );
  facesStorageConstruction(builder, width, height, depth);
  const run: number = depth - STORAGE_CONSTRUCTION_ESTIMATES.panel - 0.03;
  for (let index: number = 1; index <= count; index++) {
    const y: number = (height * (index - 0.5)) / count;
    const front: number = make.pulls
      ? face + STORAGE_CONSTRUCTION_ESTIMATES.pull
      : face;
    builder.box(
      `box-${index}`,
      AutoMovieEngineVector3.create(width - 0.06, height / count - 0.06, run),
      AutoMovieEngineVector3.create(
        0,
        y,
        face - STORAGE_CONSTRUCTION_ESTIMATES.panel - run / 2,
      ),
      { color: "#c9a77c", density: 0.1 },
    );
    builder.box(
      `front-${index}`,
      AutoMovieEngineVector3.create(
        width - 0.02,
        height / count - 0.02,
        STORAGE_CONSTRUCTION_ESTIMATES.panel,
      ),
      AutoMovieEngineVector3.create(0, y, face - STORAGE_CONSTRUCTION_ESTIMATES.panel / 2),
      {
        color:
          make.color === STORAGE_CONSTRUCTION_WOOD ? STORAGE_CONSTRUCTION_FRONT : make.color,
      },
    );
    if (make.pulls)
      builder.rod(
        `pull-${index}`,
        STORAGE_CONSTRUCTION_ESTIMATES.pull / 2,
        AutoMovieEngineVector3.create(
          -STORAGE_CONSTRUCTION_ESTIMATES.grip / 2,
          y,
          face + STORAGE_CONSTRUCTION_ESTIMATES.pull,
        ),
        AutoMovieEngineVector3.create(
          STORAGE_CONSTRUCTION_ESTIMATES.grip / 2,
          y,
          face + STORAGE_CONSTRUCTION_ESTIMATES.pull,
        ),
        { color: STORAGE_CONSTRUCTION_HARDWARE },
      );
    builder.affordance({
      id: `drawer${index}`,
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, y, front),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      travel: d.travel!,
      parts: make.pulls
        ? [`front-${index}`, `pull-${index}`, `box-${index}`]
        : [`front-${index}`, `box-${index}`],
    });
    if (make.pulls)
      builder.affordance({
        id: `pull${index}`,
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, y, front),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        grip: "power",
        aperture: STORAGE_CONSTRUCTION_ESTIMATES.pull,
        length: STORAGE_CONSTRUCTION_ESTIMATES.grip,
        rides: `drawer${index}`,
      });
  }
}
