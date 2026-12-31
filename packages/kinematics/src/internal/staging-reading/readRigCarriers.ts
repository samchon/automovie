import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Units of the limits of a carrier. */
const LIMITS = {
  speed: "m/s",
  acceleration: "m/s2",
  braking: "m/s2",
  turn: "deg/s",
  turnAcceleration: "deg/s2",
  roll: "deg/s",
  power: "W",
} as const;

/** Find the links that stand on ends, with these ends. */
export function readRigCarriers(
  { rig, names, places }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): readonly IAutoMovieResolvedRig.ICarrier[] {
  const carriers: Map<string, number> = new Map<string, number>();
  return (rig.carriers ?? []).map((
    carrier,
    index: number,
  ): IAutoMovieResolvedRig.ICarrier => {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = ["carriers", index];
    const link: AutoMovieGeometryRigReadingOperations.IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(carrier.link);
    if (link?.kind !== "link")
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "link"], carrier.link, "a link", rig.links.map((
      { id },
    ): string => id));
    const first: number | undefined = carriers.get(carrier.link);
    if (first !== undefined)
      refuseTwice([...segments, "link"], carrier.link, `carriers.${first} states this link already.`);
    carriers.set(carrier.link, first ?? index);
    carrier.ends.forEach((end: string, number: number): void => {
      if (names.ends.has(end) === false)
        AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "ends", number], end, "an end", names.ends.keys());
      else if (carrier.ends.indexOf(end) < number)
        refuseTwice([...segments, "ends", number], end, `"${end}" bears this link already.`);
    });
    for (const limit of Object.keys(LIMITS) as (keyof typeof LIMITS)[])
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, limit], carrier[limit], { above: 0, unit: LIMITS[limit] });
    return {
      link: link?.kind === "link" ? places[link.index]! : -1,
      ends: Int32Array.from(carrier.ends, (end: string): number => names.ends.get(end) ?? -1),
    };
  });

  function refuseTwice(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: string,
    reason: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "duplicate",
      segments,
      value,
      expected: "Each name once",
      reason,
      fix: "Remove one of both.",
    });
  }
}
