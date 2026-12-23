import { AutoMovieGeometryModelValidationOperations, AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type {
  IAutoMovieAxisFrame,
  IAutoMovieBone,
  IAutoMovieExportError,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";

/**
 * Check an edit's joints and count the bytes of its copy.
 *
 * Rest TRS has ten doubles. Each angle a frame gives has a sign and a neutral value,
 * whatever angles the rig's frame type names.
 */
export function inspectShapeRig(
  skeleton: IAutoMovieSkeleton | null,
  frame: AutoMovieExport.IShapeFrame,
  errors: IAutoMovieExportError[],
): number {
  if (!frame.restFrames && !frame.restTransforms) return 0;
  const bones: Set<IAutoMovieBone["bone"]> = new Set(
    skeleton?.bones.map(
      (bone: IAutoMovieBone): IAutoMovieBone["bone"] => bone.bone,
    ),
  );
  let bytes: number = 0;
  const collector: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  if (frame.restTransforms)
    for (
      const bone of
      Object.keys(frame.restTransforms) as IAutoMovieBone["bone"][]
    ) {
      const rest: IAutoMovieTransform | undefined = frame.restTransforms[bone];
      if (!rest || !bones.has(bone)) {
        invalid("restTransforms", bone);
        continue;
      }
      const { translation: p, rotation: q }: IAutoMovieTransform = rest;
      const before: number = collector.items.length;
      AutoMovieGeometryModelValidationOperations.validateTransformScalars({
        transform: rest,
        path: bone,
        label: "Rest",
        collector,
      });
      // Detect binary32 conversion overflow of rest transform components.
      if (collector.items.length !== before ||
          [p.x, p.y, p.z, q.x, q.y, q.z, q.w].some((value: number): boolean => Math.abs(Math.fround(value)) === Infinity))
        invalid("restTransforms", bone);
      bytes += 80;
    }
  if (frame.restFrames)
    for (const bone of Object.keys(frame.restFrames) as IAutoMovieBone["bone"][]) {
      const rest: IAutoMovieRestFrame | undefined = frame.restFrames[bone];
      if (!rest || !bones.has(bone)) {
        invalid("restFrames", bone);
        continue;
      }
      for (const axis of Object.values(rest) as (IAutoMovieAxisFrame | undefined)[]) {
        if (!axis) continue;
        if (axis.sign !== 1 && axis.sign !== -1)
          invalid("restFrames", bone);
        bytes += 16;
      }
    }
  return bytes;

  function invalid(field: string, bone: string): void {
    errors.push(
      exportError(
        "binding",
        "frame." + field,
        bone,
        "An existing joint and a finite rest frame",
        "The edit cannot bind to the template skeleton.",
        "Synchronize the master rig before capture.",
      ),
    );
  }
}
