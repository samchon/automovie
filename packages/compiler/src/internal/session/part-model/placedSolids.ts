import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import { rigidFrame } from "../../rig-reading/rigidFrame";

/** The solids of a part model that rests at a frame, in the space of that frame. */
export function placedSolids(
  compiled: IAutoMovieGeometryPartCompiled,
  frame: IAutoMovieTransform,
): readonly IAutoMoviePhysicalShape[] {
  const place = AutoMovieGeometryRigidTransform.prepareCompose(rigidFrame(frame));
  return Object.values(compiled.solids).flatMap((shapes) =>
    shapes.map((shape) => ({ ...shape, transform: place(shape.transform) })),
  );
}
