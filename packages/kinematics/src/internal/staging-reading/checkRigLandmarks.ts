import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieLandmarkSet,
  IAutoMovieRigSite,
} from "@automovie/interface";


/**
 * Test the keypoint pictures of a rig: that each point has a place on it, and each shape
 * its points.
 *
 * Whether a place on a drawn surface exists is known to whoever draws the body, so its
 * weight alone is tested here.
 */
export function checkRigLandmarks(
  { rig, names }: Reading.IRigLayout,
  report: Reading.IReadingReport,
): void {
  rig.landmarks?.forEach(({ points, layers, height }, index: number): void => {
    const segments: Reading.ReadingPath = ["landmarks", index];
    const known: ReadonlySet<string> = new Set(points.map(({ id }): string => id));
    points.forEach(({ id, source, cover }, number: number): void => {
      const place: Reading.ReadingPath = [...segments, "points", number];
      source.forEach((
        part: IAutoMovieLandmarkSet.ISource,
        at: number,
      ): void => {
        if (part.type !== "joint") return;
        const frame: Reading.IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(part.joint);
        if (frame === undefined || frame.kind === "loose")
          Reading.refuseName(report, [...place, "source", at, "joint"], part.joint, "a link or a site", [
            ...rig.links.map((link): string => link.id), ...(rig.sites ?? []).map((
              site: IAutoMovieRigSite,
            ): string => site.id),
          ]);
      });
      const sum: number = source.reduce((total: number, { weight }): number => total + weight, 0);
      if (Math.abs(sum - 1) > Reading.UNIT_TOLERANCE)
        Reading.addFinding(report, {
          kind: "range",
          segments: [...place, "source"],
          value: sum,
          expected: `Weights that sum to 1 within ${Reading.UNIT_TOLERANCE}`,
          reason: `The weights of "${id}" sum to ${sum}, so its place depends on where the world begins.`,
          fix: "Divide each weight by the sum.",
          ...(Math.abs(sum) > Reading.UNIT_TOLERANCE ? { remedy: { at: [...place, "source"], to: source.map((
            part,
          ) => ({ ...part, weight: part.weight / sum })), note: "Each weight is read as divided by the sum." } } : {}),
        });
      Reading.checkNumber(report, [...place, "cover"], cover, { least: 0, unit: "m" });
    });
    layers.forEach((
      layer: readonly IAutoMovieLandmarkSet.IShape[],
      depth: number,
    ): void => layer.forEach((
      shape,
      order: number,
    ): void => {
      const place: Reading.ReadingPath = [...segments, "layers", depth, order];
      const ends: readonly (readonly [field: string, point: string])[] =
        shape.type === "disc" ? [["at", shape.at]] : [["from", shape.from], ["to", shape.to]];
      for (const [field, point] of ends)
        if (known.has(point) === false)
        Reading.refuseName(report, [...place, field], point, "a point of the set", known);
      if (shape.type === "disc")
        Reading.checkNumber(report, [...place, "radius"], shape.radius, { above: 0, unit: "px" });
      else Reading.checkNumber(report, [...place, "width"], shape.width, { above: 0, unit: "px" });
      shape.color.forEach((share: number, channel: number): void => void Reading.checkNumber(report, [...place, "color", channel], share, { least: 0, most: 1 }));
    }));
    Reading.checkNumber(report, [...segments, "height"], height, { above: 0, unit: "px" });
  });
}
