import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/** Test that each sound of a rig moves coordinates that the rig has. */
export function checkRigSounds(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): void {
  layout.rig.sounds?.forEach(({ values }, index: number): void =>
    values.forEach(({ value, ...coordinate }, number: number): void => {
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = ["sounds", index, "values", number];
      AutoMovieGeometryRigReadingOperations.findRigCoordinate(layout, report, place, coordinate);
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "value"], value, {});
    }),
  );
}
