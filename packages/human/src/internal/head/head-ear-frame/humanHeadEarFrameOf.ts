import {
  AutoMovieGeometryViewCurves,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewCurves,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_EAR_FRAME_LEAN } from "./HUMAN_HEAD_EAR_FRAME_LEAN";

/**
 * Orient once at tragion and place the chosen highest/lowest endpoints.
 * The derivative belongs to the original side guide, not a finished scalp
 * normal or a published individual auricular orientation.
 */
export function humanHeadEarFrameOf(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  sign: 1 | -1,
  ear: IAutoMovieHumanEar,
  top?: number,
): IAutoMovieHumanHeadEarFrame.IFrame {
  const source: IAutoMovieViewCurves.IResult =
    AutoMovieGeometryViewCurves.create(mass);
  const outline: IAutoMovieViewOutline.IOutline | null =
    source.curves.find(
      (curve: IAutoMovieViewCurves.ICurve): boolean =>
        curve.name === "side.positive",
    )?.outline ?? null;
  if (outline === null)
    throw new Error(
      `Ear orientation needs the actual original head side guide: ${source.diagnostics.map((d: { detail: string }): string => d.detail).join("; ")}`,
    );
  const reading =
    AutoMovieGeometryViewOutlineRead.at(outline, plan.landmarks.tragion[1]);
  if (!reading.success || reading.value.stationJet === null)
    throw new Error(
      "Ear orientation needs a side-guide derivative at tragion",
    );
  const n: [number, number, number] = unit([
    0,
    -reading.value.stationJet[0],
    sign,
  ]);
  const a: [number, number, number] = unit(
    reject(
      [
        -Math.sin(HUMAN_HEAD_EAR_FRAME_LEAN),
        Math.cos(HUMAN_HEAD_EAR_FRAME_LEAN),
        0,
      ],
      n,
    ),
  );
  const b: [number, number, number] = unit(
    reject(
      reject(
        [
          Math.cos(HUMAN_HEAD_EAR_FRAME_LEAN),
          Math.sin(HUMAN_HEAD_EAR_FRAME_LEAN),
          0,
        ],
        n,
      ),
      a,
    ),
  );
  const length: number = ear.length * plan.scale;
  const highest: number = top ?? plan.subnasale + length * a[1];
  // ESTIMATE. Cho et al. (2025), adult female CT series, left column.
  // Transfer within-protocol ratios to each ear, independent of side or sex.
  // g-h and lobular length scale with sa-sba. Only b-k uses c-j breadth.
  const lobuleEstimate: number = ear.length * (23.5 / 64.5);
  const conchaEstimate: number = ear.length * (27 / 64.5);
  const lobuleLength: number = ear.lobuleLength ?? lobuleEstimate;
  const conchaLength: number = ear.conchaLength ?? conchaEstimate;
  const conchaBreadth: number = ear.conchaBreadth ??
    ear.breadth * (18.2 /
    27.5);
  // Geometric assumption: seat the ascending helix at the top of the
  // expected concha. A bowl edit alone cannot move this scalp landmark.
  const attachmentDrop: number = ear.attachmentDrop ??
    ear.length - lobuleEstimate - conchaEstimate;
  if (!(attachmentDrop > 0 && attachmentDrop < ear.length &&
    lobuleLength + conchaLength < ear.length))
    throw new Error("Concha, lobule and attachment must fit the auricle");
  return {
    n,
    a,
    b,
    top: highest,
    bottom: highest - length * a[1],
    length,
    breadth: ear.breadth * plan.scale,
    protrusion: ear.protrusion * plan.scale,
    lobuleLength: lobuleLength * plan.scale,
    conchaLength: conchaLength * plan.scale,
    conchaBreadth: conchaBreadth * plan.scale,
    attachmentDrop: attachmentDrop * plan.scale,
    // Geometric assumption: a semicircular transverse bowl section.
    conchaDepth: (ear.conchaDepth ?? conchaBreadth / 2) * plan.scale,
    // Babacan and Özkaya (2026), A13–15 relative to A1. These are
    // proportional estimates from one photographic protocol, not regressions.
    helixWidth: (ear.helixWidth ?? ear.length * (3.47 / 71.09)) * plan.scale,
    scaphaWidth: (ear.scaphaWidth ?? ear.length * (3.27 / 71.09)) * plan.scale,
    antihelixWidth: (ear.antihelixWidth ?? ear.length * (4.3 / 71.09)) * plan.scale,
    // Danter et al. (1996) ultrasound. Assume symmetric soft-tissue layers.
    plateThickness: (ear.plateThickness ?? 2 * (0.8 + 0.6) + 0.6) * plan.scale,
    sign,
  };
}

/**
 * Normalize a nondegenerate geometric vector.
 */
function unit(v: [number, number, number]): [number, number, number] {
  const length: number = Math.hypot(...v);
  if (length <= 0 || Math.abs(length) === Infinity)
    throw new Error("Ear frame has a degenerate orientation");
  return [v[0] / length, v[1] / length, v[2] / length];
}

/**
 * Remove the component along a unit vector.
 */
function reject(
  v: [number, number, number],
  u: [number, number, number],
): [number, number, number] {
  const dot: number = v[0] * u[0] + v[1] * u[1] + v[2] * u[2];
  return [v[0] - dot * u[0], v[1] - dot * u[1], v[2] - dot * u[2]];
}
