import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieWorldBounds as Bounds,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerModel as Model,
} from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";

/** Resolve world-space collision solids for stationary fixed props once per flight batch. */
export function collectFixedPropObstacles(
  snapshot: IPerformanceSnapshot,
  modelService: IAutoMovieCompilerRequest["model"],
): readonly collectFixedPropObstacles.IObstacle[] {
  const obstacles: collectFixedPropObstacles.IObstacle[] = [];
  for (let i = 0; i < snapshot.props.length; ++i) {
    const prop = snapshot.props[i]!;
    if (!prop.fixed || !prop.subject || prop.soft || prop.tracks?.length)
      continue;
    const source: Model.ISource = prop.subject.type === "reference"
      ? {
          target: prop.subject.target,
          id: prop.subject.id,
          scope: prop.subject.scope,
        }
      : {
          target: prop.subject.type,
          id: prop.subject.id,
          scope: [
            ...(snapshot.selection.scope ?? []),
            { type: "performance", id: snapshot.selection.id },
            { type: "prop", id: prop.id },
          ],
        };
    const product = modelService.product(source, { type: "solids" });
    if (!product.success) continue;
    const solids: { bounds: Bounds; nearest: ReturnType<typeof Geometry.preparePhysicalShapeNearest> }[] = [];
    for (const list of Object.values(product.value)) {
      for (let j = 0; j < list.length; ++j) {
        const shape = list[j]!;
        solids.push({
          bounds: Geometry.preparePhysicalShapeBounds(shape)(prop.frame),
          nearest: Geometry.preparePhysicalShapeNearest(shape),
        });
      }
    }
    if (solids.length)
      obstacles.push({ id: prop.id, frame: prop.frame, solids });
  }
  return obstacles;
}

export namespace collectFixedPropObstacles {
  export interface IObstacle {
    readonly id: string;
    readonly frame: Frame;
    readonly solids: readonly {
      readonly bounds: Bounds;
      readonly nearest: ReturnType<typeof Geometry.preparePhysicalShapeNearest>;
    }[];
  }
}
