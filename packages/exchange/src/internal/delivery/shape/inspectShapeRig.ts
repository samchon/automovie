import { AutoMovieGeometryModelValidationOperations, AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAxisFrame,
  IAutoMovieBone,
  IAutoMovieExportError,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";

/** Rest TRS has ten doubles. Each clinical override has a sign and a neutral angle. */
export function inspectShapeRig(
  skeleton: IAutoMovieSkeleton | null,
  frame: AutoMovieExport.IShapeFrame,
  errors: IAutoMovieExportError[],
): number {
  if (!frame.restFrames && !frame.restTransforms) return 0;
  const bones: Set<AutoMovieHumanoidBone> = new Set(
    skeleton?.bones.map(
      (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
    ),
  );
  let bytes: number = 0;
  const collector: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  if (frame.restTransforms)
    for (
      const bone of
      Object.keys(frame.restTransforms) as AutoMovieHumanoidBone[]
    ) {
      const rest: IAutoMovieTransform | undefined = frame.restTransforms[bone];
      if (!rest || !bones.has(bone)) {
        invalid("restTransforms", bone);
        continue;
      }
      const { translation: p, rotation: q, scale: s }: IAutoMovieTransform = rest;
      const before: number = collector.items.length;
      AutoMovieGeometryModelValidationOperations.validateTransformScalars({
        transform: rest,
        path: bone,
        label: "Rest",
        collector,
      });
      // Detect binary32 conversion overflow of rest transform components.
      if (collector.items.length !== before ||
          [p.x, p.y, p.z, q.x, q.y, q.z, q.w].some((value: number): boolean => Math.abs(Math.fround(value)) === Infinity) ||
          [s.x, s.y, s.z].some((value: number): boolean => Math.abs(value) === Infinity))
        invalid("restTransforms", bone);
      bytes += 80;
    }
  if (frame.restFrames)
    for (const bone of Object.keys(frame.restFrames) as AutoMovieHumanoidBone[]) {
      const rest: IAutoMovieRestFrame | undefined = frame.restFrames[bone];
      if (!rest || !bones.has(bone)) {
        invalid("restFrames", bone);
        continue;
      }
      for (const key of ["flexion", "abduction", "twist"] as const) {
        const axis: IAutoMovieAxisFrame | undefined = rest[key];
        if (!axis) continue;
        const validNeutral: boolean =
          axis.neutral > -Infinity && axis.neutral < Infinity;
        if (
          (axis.sign !== 1 &&
          axis.sign !== -1) ||
          !validNeutral
        )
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
