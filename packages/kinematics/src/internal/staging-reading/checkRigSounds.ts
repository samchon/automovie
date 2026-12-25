import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

/** Test that each sound of a rig moves coordinates that the rig has. */
export function checkRigSounds(
  layout: Reading.IRigLayout,
  report: Reading.IReadingReport,
): void {
  layout.rig.sounds?.forEach(({ values }, index: number): void =>
    values.forEach(({ value, ...coordinate }, number: number): void => {
      const place: Reading.ReadingPath = ["sounds", index, "values", number];
      Reading.findRigCoordinate(layout, report, place, coordinate);
      Reading.checkNumber(report, [...place, "value"], value, {});
    }),
  );
}
