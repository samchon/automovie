import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

/** Index each profile bone's first segment slot. */
export function indexPhysicalSupportSegments(
  profile: IAutoMoviePhysicalProfile,
): Readonly<Record<string, number | undefined>> {
  const indices: Record<string, number | undefined> = Object.create(null);
  profile.segments.forEach(({ bone }, index): void => {
    indices[bone] ??= index;
  });
  return indices;
}
