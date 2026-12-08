import type {
  IAutoMovieTextureReference,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Admit a canonical reference's coordinate set, color space and transform
 * scale. Slot enumeration already normalized it, so this reads no union.
 */
export function validateTextureReference(
  reference: IAutoMovieTextureReference,
  path: string,
  expectedColorSpace: "srgb" | "linear",
  collector: IAutoMovieViolationAppendSink,
): void {
  if (reference.texCoord !== 0)
    collector.push(
      "range",
      `${path}.texCoord`,
      "a surface carries one coordinate set; a packed atlas and a second set are a decided exclusion, so only UV set 0 exists to select",
      reference.texCoord,
    );
  if (reference.colorSpace !== expectedColorSpace)
    collector.push(
      "type",
      `${path}.colorSpace`,
      `this texture slot requires ${expectedColorSpace} color space`,
      reference.colorSpace,
    );
  if (reference.transform !== undefined)
    for (const axis of ["x", "y"] as const)
      if (reference.transform.scale[axis] === 0)
        collector.push(
          "range",
          `${path}.transform.scale.${axis}`,
          `texture scale ${axis} must be non-zero`,
          reference.transform.scale[axis],
        );
}
