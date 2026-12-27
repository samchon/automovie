import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { ISolidUnit } from "./ISolidUnit";
import type { IUnitShapes } from "./IUnitShapes";

/**
 * Prepare to take the solids of units as a distance needs them, each unit once.
 *
 * Their balls, search trees and convex forms follow from the shapes alone, so they serve every
 * second, every movement and every carrier.
 */
export function prepareShapes(): IUnitShapes {
  const shapes: Map<ISolidUnit, AutoMoviePhysicsClearancePreparing.IPrepared> = new Map();
  return {
    shapeOf: (unit) => {
      let shape: AutoMoviePhysicsClearancePreparing.IPrepared | undefined = shapes.get(unit);
      if (shape === undefined) {
        shape = AutoMoviePhysicsClearancePreparing.prepare({
          links: [{ parent: -1, line: null, solids: unit.solids }],
        }).value;
        shapes.set(unit, shape);
      }
      return shape;
    },
    proveOver: AutoMoviePhysicsClearanceProof.prepare(),
  };
}
