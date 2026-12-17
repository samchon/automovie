import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { ITableTopFace } from "./ITableTopFace";
import { TABLE_ALTAR_PEDESTAL } from "./TABLE_ALTAR_PEDESTAL";
import { TABLE_LEG_INSET } from "./TABLE_LEG_INSET";
import { TABLE_LEG_RADIUS } from "./TABLE_LEG_RADIUS";

/** Evaluate the chosen arm in its declared order. Vertical rods point along +Y. */
export function emitTableSolids(
  top: ITableTopFace,
  builder: {
    box(
      ...args: Parameters<AutoMovieArchetypeBuilder<string, string>["box"]>
    ): void;
    rod(
      ...args: Parameters<AutoMovieArchetypeBuilder<string, string>["rod"]>
    ): void;
  },
): void {
  const { length, height, depth, slab } = top;
  for (const solid of top.solids) {
    const id: string = solid.part;
    switch (solid.type) {
      case "slab":
        builder.box(
          id,
          AutoMovieCoreVector3.create(length, solid.thickness, depth),
          AutoMovieCoreVector3.create(0, height - solid.thickness / 2, 0),
          { color: "#a9825a" },
        );
        break;
      case "pedestal": {
        const wide: number = length * TABLE_ALTAR_PEDESTAL.width;
        const deep: number = depth * TABLE_ALTAR_PEDESTAL.depth;
        builder.box(
          id,
          AutoMovieCoreVector3.create(wide, height - slab, deep),
          AutoMovieCoreVector3.create(
            solid.x * (length / 2 - TABLE_LEG_INSET - wide / 2),
            (height - slab) / 2,
            0,
          ),
          { color: "#a9825a" },
        );
        break;
      }
      case "base": {
        const overhang: number = solid.overhang;
        builder.box(
          id,
          AutoMovieCoreVector3.create(length, height - slab, depth - overhang),
          AutoMovieCoreVector3.create(0, (height - slab) / 2, -overhang / 2),
          { color: "#d9d5cc", density: 0.3 },
        );
        break;
      }
      case "leg": {
        const x: number = solid.x * (length / 2 - TABLE_LEG_INSET);
        const z: number = solid.z * (depth / 2 - TABLE_LEG_INSET);
        builder.rod(
          id,
          TABLE_LEG_RADIUS,
          AutoMovieCoreVector3.create(x, 0, z),
          AutoMovieCoreVector3.create(x, height - slab, z),
          { color: "#a9825a" },
        );
        break;
      }
    }
  }
}
