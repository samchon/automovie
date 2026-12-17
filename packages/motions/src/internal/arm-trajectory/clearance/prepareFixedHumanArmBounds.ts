import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";

/** Share the fixed obstacle bounds of one trajectory across pairs and sweeps. */
export function prepareFixedHumanArmBounds(): {
  world: (
    obstacle: IAutoMovieMotionHumanArmGeometry.IShape,
  ) => HumanArmTrajectoryBox;
  distance: (
    obstacle: IAutoMovieMotionHumanArmGeometry.IShape,
  ) => ReturnType<typeof prepareHumanArmShapeBoxDistance>;
} {
  type Shape = IAutoMovieMotionHumanArmGeometry.IShape;
  type Distance = ReturnType<typeof prepareHumanArmShapeBoxDistance>;
  type Project = ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBounds>;
  const projectors = new WeakMap<IAutoMoviePhysicalShape, Project>();
  const placed = new WeakMap<Shape, HumanArmTrajectoryBox>();
  const distances = new WeakMap<Shape, Distance>();
  return { world, distance };

  function world(obstacle: Shape): HumanArmTrajectoryBox {
    const known = placed.get(obstacle);
    if (known !== undefined) return known;
    const shape = obstacle.shape;
    let project = projectors.get(shape);
    if (project === undefined) {
      project = AutoMovieCorePhysics.preparePhysicalShapeBounds(shape);
      projectors.set(shape, project);
    }
    const box = project(obstacle.pose);
    placed.set(obstacle, box);
    return box;
  }

  function distance(obstacle: Shape): Distance {
    const known = distances.get(obstacle);
    if (known !== undefined) return known;
    const read = prepareHumanArmShapeBoxDistance(obstacle);
    distances.set(obstacle, read);
    return read;
  }
}
