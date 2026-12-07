import { AutoMovieEngineVector3 } from "@automovie/engine";

import { TRANSIT_BUS_ARCH_HALF } from "./TRANSIT_BUS_ARCH_HALF";
import { TRANSIT_BUS_ARCH_TOP } from "./TRANSIT_BUS_ARCH_TOP";
import { TRANSIT_BUS_AXLES } from "./TRANSIT_BUS_AXLES";
import { TRANSIT_BUS_BODY } from "./TRANSIT_BUS_BODY";
import { TRANSIT_BUS_CEILING } from "./TRANSIT_BUS_CEILING";
import { TRANSIT_BUS_DOOR_HEIGHT } from "./TRANSIT_BUS_DOOR_HEIGHT";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_GLASS } from "./TRANSIT_BUS_GLASS";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { TRANSIT_BUS_SKIRT } from "./TRANSIT_BUS_SKIRT";
import { TRANSIT_BUS_WALL } from "./TRANSIT_BUS_WALL";
import type { TransitBusBuilder } from "./TransitBusBuilder";

/** Builds a bounded side-wall run; only the sill needs wheel cutouts. */
export function addTransitBusWall(
  builder: Pick<TransitBusBuilder, "box">,
  side: -1 | 1,
  start: number,
  end: number,
  id: string,
): void {
  const skin: number = side * (TRANSIT_BUS_HALF_WIDTH - TRANSIT_BUS_WALL / 2);
  const sill: number = TRANSIT_BUS_FLOOR + 0.93;
  const glassTop: number = TRANSIT_BUS_FLOOR + TRANSIT_BUS_DOOR_HEIGHT;
  const panels: number = Math.ceil((end - start) / 1.45);
  const pitch: number = (end - start) / panels;
  for (let i: number = 0; i < panels; ++i) {
    const z: number = start + i * pitch;
    builder.box(
      id + "-post-" + i,
      AutoMovieEngineVector3.create(TRANSIT_BUS_WALL, glassTop - sill, 0.07),
      AutoMovieEngineVector3.create(skin, (sill + glassTop) / 2, z + 0.035),
      TRANSIT_BUS_BODY,
    );
    builder.box(
      id + "-window-" + i,
      AutoMovieEngineVector3.create(
        TRANSIT_BUS_WALL,
        glassTop - sill,
        pitch - 0.07,
      ),
      AutoMovieEngineVector3.create(
        skin,
        (sill + glassTop) / 2,
        z + (pitch + 0.07) / 2,
      ),
      TRANSIT_BUS_GLASS,
    );
  }
  if (side === 1)
    builder.box(
      id + "-header",
      AutoMovieEngineVector3.create(TRANSIT_BUS_WALL, TRANSIT_BUS_CEILING - glassTop, end - start),
      AutoMovieEngineVector3.create(
        skin,
        (TRANSIT_BUS_CEILING + glassTop) / 2,
        (end + start) / 2,
      ),
      TRANSIT_BUS_BODY,
    );

  let cursor: number = start;
  for (const axle of ["rear", "front"] as const) {
    const left: number = Math.max(
      start,
      TRANSIT_BUS_AXLES[axle] - TRANSIT_BUS_ARCH_HALF,
    );
    const right: number = Math.min(
      end,
      TRANSIT_BUS_AXLES[axle] + TRANSIT_BUS_ARCH_HALF,
    );
    if (left >= right) continue;
    if (cursor < left)
      builder.box(
        id + "-sill-before-" + axle,
        AutoMovieEngineVector3.create(TRANSIT_BUS_WALL, sill - TRANSIT_BUS_SKIRT, left - cursor),
        AutoMovieEngineVector3.create(
          skin,
          (sill + TRANSIT_BUS_SKIRT) / 2,
          (cursor + left) / 2,
        ),
        TRANSIT_BUS_BODY,
      );
    builder.box(
      id + "-arch-" + axle,
      AutoMovieEngineVector3.create(
        TRANSIT_BUS_WALL,
        sill - TRANSIT_BUS_ARCH_TOP,
        right - left,
      ),
      AutoMovieEngineVector3.create(
        skin,
        (sill + TRANSIT_BUS_ARCH_TOP) / 2,
        (left + right) / 2,
      ),
      TRANSIT_BUS_BODY,
    );
    cursor = right;
  }
  if (cursor < end)
    builder.box(
      id + "-sill-end",
      AutoMovieEngineVector3.create(TRANSIT_BUS_WALL, sill - TRANSIT_BUS_SKIRT, end - cursor),
      AutoMovieEngineVector3.create(
        skin,
        (sill + TRANSIT_BUS_SKIRT) / 2,
        (cursor + end) / 2,
      ),
      TRANSIT_BUS_BODY,
    );
}
