import type {
  IAutoMovieEnvironmentOutline,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

export function environmentOutline(
  outline: IAutoMovieEnvironmentOutline, frame: IAutoMovieRigidTransform, height: number = 0,
): { boundary: IAutoMovieVector3[]; holes: IAutoMovieVector3[][] } {
  const point = preparePoint(frame);
  const world = ({ x, z }: { x: number; z: number }): IAutoMovieVector3 => point(
    { x, y: height, z },
  );
  if (outline.type === "polygon") return {
    boundary: outline.vertices.map(world), holes: (outline.holes ?? []).map((
      ring,
    ) => ring.map(world)),
  };
  if (outline.type !== "rectangle") throw new RangeError("Unknown outline type");
  const { x, z, width, depth } = outline;
  if (width <= 0 || depth <= 0)
    throw new RangeError("A rectangle needs positive spans");
  return {
    boundary: [{ x, z }, { x: x + width, z }, { x: x + width, z: z + depth }, { x, z: z + depth }].map(
      world,
    ),
    holes: [],
  };
}
