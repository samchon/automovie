import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { STORAGE_CONSTRUCTION_ESTIMATES } from "./STORAGE_CONSTRUCTION_ESTIMATES";
import { STORAGE_CONSTRUCTION_FRONT } from "./STORAGE_CONSTRUCTION_FRONT";
import { STORAGE_CONSTRUCTION_HARDWARE } from "./STORAGE_CONSTRUCTION_HARDWARE";
import { STORAGE_CONSTRUCTION_WOOD } from "./STORAGE_CONSTRUCTION_WOOD";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import type { StorageConstructionDrawn } from "./StorageConstructionDrawn";
import { facesStorageConstruction } from "./facesStorageConstruction";

/**
 * A wardrobe: a carcass box and two doors meeting at the middle, each hinged
 * on its outer edge and pulled near the meeting edge; a positive travel
 * swings a door out toward `+Z`.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function wardrobeStorageConstruction(
  builder: StorageConstructionBuilder,
  d: StorageConstructionDrawn,
): void {
  const width: number = d.width!;
  const height: number = d.height!;
  const depth: number = d.depth!;
  const face: number = depth / 2;
  const pull: number = d.pullHeight!;
  builder.box(
    "carcass",
    AutoMovieCoreVector3.create(
      width,
      height,
      depth - STORAGE_CONSTRUCTION_ESTIMATES.panel,
    ),
    AutoMovieCoreVector3.create(
      0,
      height / 2,
      -STORAGE_CONSTRUCTION_ESTIMATES.panel / 2,
    ),
    { color: STORAGE_CONSTRUCTION_WOOD, density: 0.3 },
  );
  facesStorageConstruction(builder, width, height, depth);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    builder.box(
      `door-${side}`,
      AutoMovieCoreVector3.create(
        width / 2,
        height,
        STORAGE_CONSTRUCTION_ESTIMATES.panel,
      ),
      AutoMovieCoreVector3.create(
        (sign * width) / 4,
        height / 2,
        face - STORAGE_CONSTRUCTION_ESTIMATES.panel / 2,
      ),
      { color: STORAGE_CONSTRUCTION_FRONT },
    );
    builder.rod(
      `pull-${side}`,
      STORAGE_CONSTRUCTION_ESTIMATES.pull / 2,
      AutoMovieCoreVector3.create(
        sign * 0.04,
        pull - STORAGE_CONSTRUCTION_ESTIMATES.grip / 2,
        face + STORAGE_CONSTRUCTION_ESTIMATES.pull,
      ),
      AutoMovieCoreVector3.create(
        sign * 0.04,
        pull + STORAGE_CONSTRUCTION_ESTIMATES.grip / 2,
        face + STORAGE_CONSTRUCTION_ESTIMATES.pull,
      ),
      { color: STORAGE_CONSTRUCTION_HARDWARE },
    );
    builder.affordance({
      id: `${side}Door`,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create((sign * width) / 2, pull, face),
        AutoMovieCoreVector3.create(0, sign, 0),
        AutoMovieCoreVector3.create(-sign, 0, 0),
      ),
      extent: null,
      travel: d.swing!,
      parts: [`door-${side}`, `pull-${side}`],
    });
    builder.affordance({
      id: `${side}Pull`,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create(
          sign * 0.04,
          pull,
          face + STORAGE_CONSTRUCTION_ESTIMATES.pull,
        ),
        AutoMovieCoreVector3.create(0, 0, 1),
        AutoMovieCoreVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: STORAGE_CONSTRUCTION_ESTIMATES.pull,
      length: STORAGE_CONSTRUCTION_ESTIMATES.grip,
      rides: `${side}Door`,
    });
  }
}
