import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/** Whether a selection names distinct shapes of a profile, at least one. */
export function physicalTrackingShapesSelected(
  profile: IAutoMoviePhysicalProfile,
  selected: readonly string[],
): boolean {
  return (
    selected.length > 0 &&
    selected.every(
      (id: string, index: number): boolean => selected.indexOf(id) === index,
    ) &&
    selected.every((id: string): boolean =>
      profile.segments.some((segment: IAutoMoviePhysicalSegment): boolean =>
        segment.shapes.some(
          (shape: IAutoMoviePhysicalShape): boolean => shape.id === id,
        ),
      ),
    )
  );
}
