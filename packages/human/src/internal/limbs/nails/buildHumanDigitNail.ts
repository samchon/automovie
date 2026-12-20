import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNail,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftPart } from "../../conic/conic-loft/humanConicLoftPart";
import type { IHumanDigitNailResult } from "./IHumanDigitNailResult";
import type { IHumanDigitNailRow } from "./IHumanDigitNailRow";
import type { IHumanDigitNailsParams } from "./IHumanDigitNailsParams";
import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";
import { buildHumanNail } from "./buildHumanNail";
import { humanNailNames } from "./humanNailNames";
import { prepareHumanNailSkinGrid } from "./prepareHumanNailSkinGrid";
import { resolveHumanDigitNailParams } from "./resolveHumanDigitNailParams";
import { sampleSplineLoftGrid } from "./sampleSplineLoftGrid";
import { sampleViewPartGrid } from "./sampleViewPartGrid";

/**
 * Construct one digit's nail unit from its placed conic-loft family, segment
 * frames, and injectable biometric/solver parameters.
 *
 * Mathematical and anatomical basis:
 * - Maps the distal segment frame into `(distal, dorsal)` coordinates per ISB
 *   phalanx convention (`hand`: `-Y` distal, `-X` dorsal; `foot`: `+X` distal,
 *   `+Y` dorsal).
 * - Samples the distal digit skin directly when possible. Reports a fallback
 *   loft through `onLoft` only when constructed. Caches a bilinear grid of
 *   step `params.skinSampling.stationStepMm` by `2pi / params.skinSampling.phaseSamples`
 *   starting `params.skinSampling.beforeJointMm` proximal of the last joint.
 * - Delegates plate, bed, strip, and frame synthesis to `buildHumanNail` with
 *   lateral margin `3 * params.chordMm`, roll prior spread
 *   `params.rollPriorSpreadRad`, and `params.solver`.
 */
export function buildHumanDigitNail(
  family: IAutoMovieHumanConicLoft.IFamily,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  params: IHumanDigitNailsParams,
  resolver?: IHumanConicLoftResolver,
  onLoft?: () => void,
): IHumanDigitNailResult {
  if (!Number.isFinite(params.chordMm) || params.chordMm <= 0)
    throw new Error("digit nail builder requires positive chordMm");
  if (
    !Number.isFinite(params.rollPriorSpreadRad) ||
    params.rollPriorSpreadRad <= 0
  )
    throw new Error("digit nail builder requires positive rollPriorSpreadRad");
  if (
    !Number.isFinite(params.skinSampling.stationStepMm) ||
    params.skinSampling.stationStepMm <= 0
  )
    throw new Error("digit nail builder requires positive stationStepMm");
  if (
    !Number.isSafeInteger(params.skinSampling.phaseSamples) ||
    params.skinSampling.phaseSamples < 36
  )
    throw new Error(
      "digit nail builder requires an integer phaseSamples of at least 36",
    );
  if (
    !Number.isFinite(params.skinSampling.beforeJointMm) ||
    params.skinSampling.beforeJointMm < 0
  )
    throw new Error("digit nail builder requires non-negative beforeJointMm");

  const row: IHumanDigitNailRow =
    params.rows.length === 1 && params.rows[0]!.digit === family.name
      ? params.rows[0]!
      : resolveHumanDigitNailParams(family.name, params).rows[0];
  const frame: IAutoMovieHumanSegmentFrame | undefined = frames.get(
    row.segment,
  );
  if (frame === undefined)
    throw new Error("frames have no distal segment " + row.segment);

  function flip(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [-a[0], -a[1], -a[2]];
  }
  const segment: IAutoMovieHumanNail.IFrame = row.hand
    ? {
        origin: frame.origin,
        distal: flip(frame.axes[1]),
        dorsal: flip(frame.axes[0]),
      }
    : {
        origin: frame.origin,
        distal: frame.axes[0],
        dorsal: frame.axes[1],
      };

  const from: number = family.knots[0]!;
  const to: number = family.knots.at(-1)!;
  const end: number = family.tips?.[1]?.tip ?? to;
  const centres: AutoMovieVector3Tuple[] = family.centres;
  let joint: number = 0;
  for (let k: number = 0; k + 2 < centres.length; ++k) {
    joint += Math.hypot(
      centres[k + 1]![0] - centres[k]![0],
      centres[k + 1]![1] - centres[k]![1],
      centres[k + 1]![2] - centres[k]![2],
    );
  }
  const first: number = Math.max(
    from,
    joint - params.skinSampling.beforeJointMm,
  );
  const count: number = Math.ceil(to - first) + 1;
  const phaseSamples: number = params.skinSampling.phaseSamples;
  const rows: number =
    Math.ceil((end - first) / params.skinSampling.stationStepMm) + 1;
  if (
    count < 2 ||
    rows < 2 ||
    !Number.isSafeInteger(count) ||
    !Number.isSafeInteger(rows * phaseSamples * 3)
  )
    throw new Error("digit nail requires a representable distal skin grid");
  const pitch: number = (end - first) / (rows - 1);
  if (!(pitch > 0 && Number.isFinite(pitch)))
    throw new Error("digit nail requires a positive finite skin grid pitch");
  const requestedStations: number[] = Array.from(
    { length: count },
    (_: unknown, i: number): number =>
      first + ((to - first) * i) / (count - 1),
  );
  // `buildHumanDigitNail` only evaluates uniform `phaseAngles` across the
  // distal skin grid, never `chain.phases`, so stripping `turn` avoids
  // redundant phase-turn scans bit-identically and sampling directly from
  // `AutoMovieGeometryLoftViewSource` + `part.axis` bypasses throwaway B-spline
  // loft creation (`AutoMovieGeometryViewLoft.create`) altogether.
  const loftFamily: IAutoMovieHumanConicLoft.IFamily =
    family.turn === undefined ? family : { ...family, turn: undefined };
  const part: IAutoMovieViewPart = humanConicLoftPart(
    loftFamily,
    requestedStations,
    resolver,
  );
  const { plate, bed }: { readonly plate: string; readonly bed: string } =
    humanNailNames(family.name);

  const directNet: Float64Array | null = sampleViewPartGrid(
    part,
    first,
    end,
    rows,
    pitch,
    phaseSamples,
    family.tips?.[1] !== null && family.tips?.[1] !== undefined,
  );
  let net: Float64Array;
  if (directNet !== null) {
    net = directNet;
  } else {
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(part);
    if (loft.chain === null)
      throw new Error("digit " + family.name + " does not loft for its nail");
    onLoft?.();
    net = sampleSplineLoftGrid(
      loft.chain,
      first,
      end,
      rows,
      pitch,
      phaseSamples,
    );
  }
  const skinGrid: IHumanNailSkinGrid = {
    net,
    rows,
    phaseSamples,
    first,
    pitch,
  };

  return {
    row: { ...row },
    nail: buildHumanNail(
      plate,
      bed,
      segment,
      { point: prepareHumanNailSkinGrid(skinGrid), first, tip: end },
      row.proportions,
      3 * params.chordMm,
      params.rollPriorSpreadRad,
      params.solver,
      skinGrid,
    ),
  };
}
