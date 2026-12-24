import type {
  IAutoMovieLandmarkSet,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { IRigPart } from "./IRigPart";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { refuseName } from "./refuseName";

/**
 * Test the keypoint pictures of a rig: that each point has a place on it, and each shape
 * its points.
 *
 * Whether a place on a drawn surface exists is known to whoever draws the body, so its
 * weight alone is tested here.
 */
export function checkRigLandmarks(
  { rig, names }: IRigLayout,
  report: IReadingReport,
): void {
  rig.landmarks?.forEach(({ points, layers, height }, index: number): void => {
    const segments: ReadingPath = ["landmarks", index];
    const known: ReadonlySet<string> = new Set(points.map(({ id }): string => id));
    points.forEach(({ id, source, cover }, number: number): void => {
      const place: ReadingPath = [...segments, "points", number];
      source.forEach((
        part: IAutoMovieLandmarkSet.ISource,
        at: number,
      ): void => {
        if (part.type !== "joint") return;
        const frame: IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(part.joint);
        if (frame === undefined || frame.kind === "loose")
          refuseName(report, [...place, "source", at, "joint"], part.joint, "a link or a site", [
            ...rig.links.map((link): string => link.id), ...(rig.sites ?? []).map((
              site: IAutoMovieRigSite,
            ): string => site.id),
          ]);
      });
      const sum: number = source.reduce((total: number, { weight }): number => total + weight, 0);
      if (Math.abs(sum - 1) > UNIT_TOLERANCE)
        addFinding(report, {
          kind: "range",
          segments: [...place, "source"],
          value: sum,
          expected: `Weights that sum to 1 within ${UNIT_TOLERANCE}`,
          reason: `The weights of "${id}" sum to ${sum}, so its place depends on where the world begins.`,
          fix: "Divide each weight by the sum.",
          ...(Math.abs(sum) > UNIT_TOLERANCE ? { remedy: { at: [...place, "source"], to: source.map((
            part,
          ) => ({ ...part, weight: part.weight / sum })), note: "Each weight is read as divided by the sum." } } : {}),
        });
      checkNumber(report, [...place, "cover"], cover, { least: 0, unit: "m" });
    });
    layers.forEach((
      layer: readonly IAutoMovieLandmarkSet.IShape[],
      depth: number,
    ): void => layer.forEach((
      shape,
      order: number,
    ): void => {
      const place: ReadingPath = [...segments, "layers", depth, order];
      const ends: readonly (readonly [field: string, point: string])[] =
        shape.type === "disc" ? [["at", shape.at]] : [["from", shape.from], ["to", shape.to]];
      for (const [field, point] of ends)
        if (known.has(point) === false)
        refuseName(report, [...place, field], point, "a point of the set", known);
      if (shape.type === "disc")
        checkNumber(report, [...place, "radius"], shape.radius, { above: 0, unit: "px" });
      else checkNumber(report, [...place, "width"], shape.width, { above: 0, unit: "px" });
      shape.color.forEach((share: number, channel: number): void => void checkNumber(report, [...place, "color", channel], share, { least: 0, most: 1 }));
    }));
    checkNumber(report, [...segments, "height"], height, { above: 0, unit: "px" });
  });
}
