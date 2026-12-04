import "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { StorageConstructionData } from "../StorageConstructionData";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { DRAWERS } from "./DRAWERS";
import { ESTIMATES } from "./ESTIMATES";
import { faces } from "./faces";
import { FRONT } from "./FRONT";
import { HARDWARE } from "./HARDWARE";

/*
 * A chest of drawers or a filing cabinet: a carcass box and a stack of
 * drawers, each a front, its pull where the cabinet has them, and a box
 * behind it on a slider that runs out along `+Z`, numbered from the bottom.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 * Parameter make: The cabinet's drawer count, pulls and finish.
 */
function drawers(
  builder: Builder,
  d: Drawn,
  make: (typeof DRAWERS)["chest"],
): void {
  const width: number = d.width!;
  const height: number = d.height!;
  const depth: number = d.depth!;
  const face: number = depth / 2;
  const count: number = make.count;
  builder.box(
    "carcass",
    StorageConstructionData.v(width, height, depth - ESTIMATES.panel),
    StorageConstructionData.v(0, height / 2, -ESTIMATES.panel / 2),
    { color: make.color, density: 0.3 },
  );
  faces(builder, width, height, depth);
  const run: number = depth - ESTIMATES.panel - 0.03;
  for (let index: number = 1; index <= count; index++) {
    const y: number = (height * (index - 0.5)) / count;
    const front: number = make.pulls ? face + ESTIMATES.pull : face;
    builder.box(
      `box-${index}`,
      StorageConstructionData.v(width - 0.06, height / count - 0.06, run),
      StorageConstructionData.v(0, y, face - ESTIMATES.panel - run / 2),
      { color: "#c9a77c", density: 0.1 },
    );
    builder.box(
      `front-${index}`,
      StorageConstructionData.v(
        width - 0.02,
        height / count - 0.02,
        ESTIMATES.panel,
      ),
      StorageConstructionData.v(0, y, face - ESTIMATES.panel / 2),
      {
        color:
          make.color === StorageConstructionData.WOOD ? FRONT : make.color,
      },
    );
    if (make.pulls)
      builder.rod(
        `pull-${index}`,
        ESTIMATES.pull / 2,
        StorageConstructionData.v(
          -ESTIMATES.grip / 2,
          y,
          face + ESTIMATES.pull,
        ),
        StorageConstructionData.v(
          ESTIMATES.grip / 2,
          y,
          face + ESTIMATES.pull,
        ),
        { color: HARDWARE },
      );
    builder.affordance({
      id: `drawer${index}`,
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        StorageConstructionData.v(0, y, front),
        StorageConstructionData.v(0, 1, 0),
        StorageConstructionData.v(0, 0, 1),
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
          StorageConstructionData.v(0, y, front),
          StorageConstructionData.v(0, 0, 1),
          StorageConstructionData.v(1, 0, 0),
        ),
        extent: null,
        grip: "power",
        aperture: ESTIMATES.pull,
        length: ESTIMATES.grip,
        rides: `drawer${index}`,
      });
  }
}

export { drawers as storageConstructionDrawers };
