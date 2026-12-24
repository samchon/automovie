import type {
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionWake,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";
import { AutoMoviePhysicsWaterSurface } from "@automovie/physics";

/** Leave film time and plan coordinates live on the prepared surface. */
export function bindWaterSurface(
  occurrence: IAutoMovieMotionOccurrence,
  displacement: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea | IAutoMovieMotionWake,
): IAutoMovieMotionMovementOutput {
  const result = displacement.type === "wake"
    ? AutoMoviePhysicsWaterSurface.prepareWake(displacement)
    : AutoMoviePhysicsWaterSurface.prepare(displacement);
  if (!result.success)
    return {
      type: "movement", occurrence,
      value: {
        success: false, value: null,
        errors: result.errors.map((error) => {
          const axis: string = "displacement." + error.axis;
          const segments: (string | number)[] = [
            ...occurrence.path,
            ...axis.split(/[.[\]]+/).filter(Boolean).map((part) =>
              /^\d+$/.test(part) ? Number(part) : part),
          ];
          return { ...error, axis, segments, path: segments.join("."),
            sources: [], iterations: occurrence.iterations };
        }),
      },
    };
  const surface = "frame" in result.value
    ? { at: result.value.frame }
    : result.value;
  return {
    type: "movement",
    occurrence,
    value: { success: true, value: { bodies: [], surface } },
  };
}
