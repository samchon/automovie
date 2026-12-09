import {
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanBreastAttachmentInput } from "./IHumanBreastAttachmentInput";
import type { IHumanBreastAttachmentPlan } from "./IHumanBreastAttachmentPlan";
import type { IHumanBreastProjectionParams } from "./IHumanBreastProjectionParams";
import { buildHumanBreastProjectionNet } from "./buildHumanBreastProjectionNet";
import { buildHumanBreastProjectionWindow } from "./buildHumanBreastProjectionWindow";
import { computeHumanBreastAttachmentShare } from "./computeHumanBreastAttachmentShare";
import { evaluateHumanBreastWallMask } from "./evaluateHumanBreastWallMask";
import { mirrorHumanBreastRelief } from "./mirrorHumanBreastRelief";
import { readHumanBreastChords } from "./readHumanBreastChords";

/**
 * Read baseline and deformed mammary port chords and distribute axial chord
 * changes across the breast mound and bilateral chest wall according to
 * injectable sharing and wall-fade parameters.
 *
 * Mathematical and anatomical basis (`Derived` axial projection & periodic
 * spline interpolation over `ESTIMATE` sharing thresholds and fade bounds;
 * superior chest-wall cup distribution references `Source`: MPFB2 target mixer):
 * - Projects current and baseline angular-correspondence port chords onto the
 *   mound axis, partitions load via `computeHumanBreastAttachmentShare`, and
 *   synthesizes C2 bilateral chest-wall relief nets modulated by
 *   `evaluateHumanBreastWallMask` and `buildHumanBreastProjectionWindow`.
 *
 * Provisional status: single-specimen calibrated sharing thresholds and fade
 * bounds (`ESTIMATE`) until multi-subject breast/chest imaging replaces them.
 *
 * @param original Baseline chest and mound attachment sources.
 * @param current Deformed chest and mound attachment sources.
 * @param underbustMm Measured underbust plane station on the trunk chart, mm.
 * @param params Injectable projection margin, grid spacing, and attachment sharing controls.
 * @returns Mound axial advance (mm) and bilateral trunk reliefs.
 */
export function planHumanBreastAttachment(
  original: IHumanBreastAttachmentInput,
  current: IHumanBreastAttachmentInput,
  underbustMm: number,
  params: Pick<
    IHumanBreastProjectionParams,
    "margin" | "netStationMm" | "netPhaseRad" | "attachment"
  >,
): IHumanBreastAttachmentPlan {
  if (params.attachment.sharedMarginGrowth < 0)
    throw new Error("breast attachment sharedMarginGrowth must be non-negative");

  const count: number = current.loop.shape?.length ?? 0;
  const empty: IHumanBreastAttachmentPlan = { advance: 0, wall: [] };
  if (count === 0 || original.loop.shape?.length !== count) return empty;
  const prior: AutoMovieVector3Tuple[] | null = readHumanBreastChords(
    original,
    count,
  );
  const next: AutoMovieVector3Tuple[] | null = readHumanBreastChords(
    current,
    count,
  );
  if (prior === null || next === null) return empty;

  const frame: IAutoMovieLoftSectionFrame = current.breast.axis.at(
    current.breast.stations[0]!,
  );
  const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.cross(frame.v, frame.u),
  );
  const reach: number[] = next.map((chord: AutoMovieVector3Tuple): number =>
    AutoMovieEngineSolidVector.dot(chord, axis),
  );
  const delta: number[] = next.map(
    (chord: AutoMovieVector3Tuple, k: number): number =>
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineSolidVector.sub(chord, prior[k]!),
        axis,
      ),
  );
  const baseline: number = Math.max(
    ...prior.map((chord: AutoMovieVector3Tuple): number =>
      Math.hypot(chord[0], chord[1], chord[2]),
    ),
  );
  const span: number =
    current.breast.stations.at(-1)! - current.breast.stations[0]! - current.rail;

  const partition: ReturnType<typeof computeHumanBreastAttachmentShare> =
    computeHumanBreastAttachmentShare(
      reach,
      delta,
      baseline,
      Math.max(0, span),
      params.attachment,
    );
  const share: number = partition.share;
  const advance: number = partition.advance;
  const residual: number[] = partition.residual;
  if (residual.every((value: number): boolean => value === 0))
    return { advance, wall: [] };

  const loop: IAutoMovieConstructionPortLoop = current.loop;
  const height: (phase: number) => number =
    AutoMovieEngineNaturalSpline.periodic(residual);
  const margin: number =
    params.margin + params.attachment.sharedMarginGrowth * share;
  const fade: (s: number, t: number) => number =
    buildHumanBreastProjectionWindow(loop, margin);
  const s0: number = loop.centre.station * 1000;
  const ds: number = loop.semi.stationMetres * 1000;
  const dt: number = loop.sense * loop.semi.phaseRadians;

  const relief: IAutoMovieLoftRelief = buildHumanBreastProjectionNet(
    "trunk.mammary.wall",
    loop,
    (s: number, t: number): number => {
      const x: number = (s - s0) / ds;
      const y: number = (t - loop.centre.phase) / dt;
      const radius: number = Math.hypot(x, y);
      const phase: number = Math.atan2(y, x);
      const shift: number = height(phase);
      return (
        fade(s, t) *
        evaluateHumanBreastWallMask(
          radius,
          phase,
          s,
          underbustMm,
          shift,
          share,
          params.attachment,
        )
      );
    },
    params,
    margin,
    share === 0 ? -Infinity : underbustMm,
  );
  relief.axis = axis;
  return {
    advance,
    wall: [relief, mirrorHumanBreastRelief(relief, relief.name + ".twin")],
  };
}
