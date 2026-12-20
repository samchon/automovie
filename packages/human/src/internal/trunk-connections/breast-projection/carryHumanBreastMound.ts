import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanBreastAttachmentParams } from "./IHumanBreastAttachmentParams";
import { advanceHumanBreastMound } from "./advanceHumanBreastMound";

/**
 * Carry a breast mound source by `advanceMm` at its receiving rail:
 * - Positive `advanceMm` translates all material stations rigidly forward
 *   (`advanceHumanBreastMound`, `Derived`).
 * - Negative `advanceMm` tapers rearward retreat cubically from `advanceMm`
 *   at the root rail to zero value, slope, and curvature at
 *   `root + proximalTaperShare * (end - root)` via two complementary periodic
 *   cubic B-spline windows that sum identically to 1 around the section,
 *   preserving distal apex geometry (`Derived` cubic B-spline taper with
 *   `ESTIMATE` taper share).
 */
export function carryHumanBreastMound(
  part: IAutoMovieViewPart,
  railMm: number,
  advanceMm: number,
  params: Pick<
    IHumanBreastAttachmentParams,
    "proximalTaperShare" | "proximalPitchMm"
  >,
): IAutoMovieViewPart {
  if (params.proximalTaperShare <= 0 || params.proximalTaperShare > 1)
    throw new Error("breast mound carry proximalTaperShare must lie in (0, 1]");
  if (params.proximalPitchMm <= 0)
    throw new Error("breast mound carry proximalPitchMm must be positive");
  if (advanceMm > 0) return advanceHumanBreastMound(part, advanceMm);
  if (advanceMm === 0) return part;

  const first: number = part.stations[0]!;
  const root: number = first + railMm;
  const hold: number =
    root + params.proximalTaperShare * (part.stations.at(-1)! - root);
  const pitch: number = params.proximalPitchMm;
  const spans: number = Math.ceil((hold - first) / pitch) + 4;
  const rows: number = spans + 3;
  const start: number = hold - spans * pitch;
  const frame: IAutoMovieLoftSectionFrame = part.axis.at(root);
  const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.cross(frame.v, frame.u),
  );
  const gain: number = advanceMm *
    AutoMovieGeometryMath.pow(pitch / (hold - root), 3);
  // Two opposite periodic cubic B-spline windows sum identically to 1 around the section.
  // Control sequence `gain * (i^3 - i)` reproduces `advanceMm * ((hold - s) / (hold - root))^3`
  // with vanishing value, first, and second derivatives at `s = hold`.
  const angular: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0];
  const heights: number[] = Array.from(
    { length: rows },
    (_: unknown, k: number): number[] => {
      const i: number = spans - k + 1;
      const value: number = k < 3 || k >= rows - 3 ? 0 : gain * (AutoMovieGeometryMath.pow(i, 3) - i);
      return angular.map((weight: number): number => value * weight);
    },
  ).flat();
  const reliefs: IAutoMovieLoftRelief[] = [0, Math.PI].map(
    (phase: number, k: number): IAutoMovieLoftRelief => ({
      name: `${part.name}.proximal.${k}`,
      stations: { start, end: hold },
      phases: { start: phase, end: phase },
      axis,
      rows,
      columns: angular.length,
      heights,
    }),
  );
  return { ...part, reliefs: [...(part.reliefs ?? []), ...reliefs] };
}
