import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/** Warn of a rig that states the comfort of some of its coordinates that can move, and not of all. */
export function checkRigComfort(
  { coordinates, freedoms }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): void {
  const moving: readonly number[] = freedoms.flatMap(
    (freedom, number: number): readonly number[] =>
      freedom !== null && coordinates[number]!.least < coordinates[number]!.most
        ? [number]
        : [],
  );
  const silent: readonly number[] = moving.filter(
    (number: number): boolean => freedoms[number]!.comfort === undefined,
  );
  if (silent.length === 0 || silent.length === moving.length) return;
  AutoMovieGeometryRigReadingOperations.addFinding(report, {
    kind: "missing",
    segments: ["joints"],
    value: silent.map((number: number): string => `${coordinates[number]!.of}.${coordinates[number]!.axis}`).join(
      ", ",
    ),
    expected: "A comfort for every coordinate that can move, or for none",
    reason: `${silent.length} of ${moving.length} coordinates state no comfort.`,
    fix: "State the comfort of these as well, in the scale of the others.",
    warning: true,
  });
}
