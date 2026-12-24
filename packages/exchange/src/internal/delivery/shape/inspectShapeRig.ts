import {
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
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
 * A joint that the template lacks is left out, and one with an unusable rest keeps the
 * template's. Rest TRS has ten doubles. Each angle a frame gives has a sign and a neutral
 * value, whatever angles the rig's frame type names.
 *
 * @todo Waits for `IAutoMovieBone` to hold joints of any name with a rest frame by axes.
 *   Until then only a rig with the names of human bones can state an edited joint.
 */
export function inspectShapeRig(
  skeleton: IAutoMovieSkeleton | null,
  frame: AutoMovieExport.IShapeFrame,
  errors: IAutoMovieExportError[],
): {
  bytes: number;
  restTransforms: Partial<Record<IAutoMovieBone["bone"], IAutoMovieTransform>>;
  restFrames: Partial<Record<IAutoMovieBone["bone"], IAutoMovieRestFrame>>;
} {
  const restTransforms: Partial<Record<IAutoMovieBone["bone"], IAutoMovieTransform>> = {};
  const restFrames: Partial<Record<IAutoMovieBone["bone"], IAutoMovieRestFrame>> = {};
  const bones: Set<IAutoMovieBone["bone"]> = new Set(
    skeleton?.bones.map(
      (bone: IAutoMovieBone): IAutoMovieBone["bone"] => bone.bone,
    ),
  );
  let bytes: number = 0;
  const collector: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  for (const [bone, rest] of Object.entries(frame.restTransforms ?? {}) as [
    IAutoMovieBone["bone"],
    IAutoMovieTransform | undefined,
  ][]) {
    if (!rest || !bones.has(bone)) {
      absent("restTransforms", bone);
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
        [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z].some((
          value: number,
        ): boolean =>
          !(Math.abs(Math.fround(value)) < Infinity))) {
      invalid(
        "restTransforms",
        bone,
        "The rest of the joint is no finite rigid frame. The joint keeps the template's.",
      );
      continue;
    }
    restTransforms[bone] = rest;
    bytes += 80;
  }
  for (const [bone, rest] of Object.entries(frame.restFrames ?? {}) as [
    IAutoMovieBone["bone"],
    IAutoMovieRestFrame | undefined,
  ][]) {
    if (!rest || !bones.has(bone)) {
      absent("restFrames", bone);
      continue;
    }
    const axes: [string, IAutoMovieAxisFrame | undefined][] = Object.entries(
      rest,
    );
    const usable: [string, IAutoMovieAxisFrame | undefined][] = axes.filter(
      ([, axis]: [string, IAutoMovieAxisFrame | undefined]): boolean =>
        axis !== undefined && (axis.sign === 1 || axis.sign === -1),
    );
    for (const [name, axis] of axes)
      if (axis && axis.sign !== 1 && axis.sign !== -1)
        invalid("restFrames", bone, `The sign of "${name}" is neither 1 nor -1. That angle keeps the template's convention.`);
    restFrames[bone] = usable.length === axes.length
      ? rest
      : (Object.fromEntries(usable) as IAutoMovieRestFrame);
    bytes += 16 * usable.length;
  }
  return { bytes, restTransforms, restFrames };

  function absent(field: string, bone: string): void {
    invalid(
      field,
      bone,
      "The template has no such joint. The edit goes on without it.",
    );
  }

  function invalid(field: string, bone: string, reason: string): void {
    errors.push(
      exportError(
        "binding",
        "frame." + field,
        bone,
        "An existing joint and a finite rest frame",
        reason,
        "Synchronize the master rig before capture.",
      ),
    );
  }
}
