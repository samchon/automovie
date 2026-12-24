import {
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IClearanceBody } from "./IClearanceBody";

/** Apply the played link coordinates in model space before the world placement. */
export function bindPropSolids(
  reader: Pick<Reader, "propPose">,
  id: string,
  drives: ReadonlySet<string>,
  rest: readonly IAutoMoviePhysicalShape[],
  resolve: (
    state: IAutoMovieModelReader.IState,
  ) => readonly IAutoMoviePhysicalShape[] | null,
): IClearanceBody["read"] {
  return (instant) => {
    const pose: ReturnType<Reader["propPose"]> = reader.propPose(id, instant);
    if (!pose.success || Object.keys(pose.value.links).length) return null;
    const { root, travels } = pose.value;
    for (const joint of drives) if (!Object.hasOwn(travels, joint)) return null;
    const state: Map<string, number[]> = new Map();
    for (const [joint, travel] of Object.entries(travels)) {
      if (travel === undefined || !Number.isFinite(travel)) return null;
      state.set(joint, [travel]);
    }
    const posed: readonly IAutoMoviePhysicalShape[] | null = resolve(
      Object.fromEntries(state),
    );
    if (
      !posed ||
      posed.length !== rest.length ||
      posed.some((shape, i) => shape.id !== rest[i]!.id)
    )
      return null;
    const world: IAutoMovieTransform = Transform.of(
      root.position,
      root.rotation,
    );
    return posed.map((shape) => Geometry.modelSolidCore(shape, world));
  };
}
