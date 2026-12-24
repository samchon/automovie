import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import type { IHumanHeadMidline } from "./IHumanHeadMidline";

/** Drop of a circular chin's 45-degree point under its foremost one, per radius. */
const SAGITTA: number = 1 - Math.SQRT1_2;

/**
 * Close the midline of a person's face from their own chords. An offset they
 * leave open takes the survey's mean head of their sex.
 *
 * @param measures The person's sex and stature, mm.
 * @param head Resolved head measures, mm.
 * @returns Places forward of the nasion and heights over the floor, mm.
 */
export function humanHeadMidlineOf(
  measures: Pick<IAutoMovieHumanBodyMeasures, "sex" | "stature">, head: IAutoMovieHumanHeadIdentity,
): IHumanHeadMidline {
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[measures.sex === "female"
    ? 0
    : 1];
  /** Mean distance of `a` ahead of `b`, at this head's length. */
  function ahead(a: Landmark, b: Landmark): number {
    return ((mean[a][0] - mean[b][0]) * head.length) / mean.headLength;
  }
  /** Mean share of the way from `a` to `b` at which `p` stands, `0` forward or `1` down. */
  function share(p: Landmark, a: Landmark, b: Landmark, axis: 0 | 1): number {
    return (mean[p][axis] - mean[a][axis]) / (mean[b][axis] - mean[a][axis]);
  }

  const menton: number = measures.stature - head.height;
  const face: number = head.faceHeight;
  const nose: number = head.face.nose.height;

  // Forward places from the nasion on.
  const gx: number = head.glabellaAheadOfNasion ?? ahead("glabella", "sellion");
  const snx: number = gx +
    (head.subnasaleAheadOfGlabella ?? ahead("subnasale", "glabella"));
  const pgx: number = gx +
    (head.pogonionAheadOfGlabella ?? ahead("promenton", "glabella"));

  // The vertical chain: the nasion stands the face height from the gnathion,
  // the chin's turn at 45 degrees between the pogonion and the menton; the
  // subnasale the nasal height under the nasion.
  const noseSquared: number = nose * nose - snx * snx;
  if (noseSquared <= 0)
    throw new Error(
      "Head nasal height cannot span its generating sagittal endpoints",
    );
  const noseRise: number = Math.sqrt(noseSquared);

  // Two measured chords place the stomion: its projection on the nose's height
  // by the law of cosines, behind the line from the nasion through the
  // subnasale, where both mean heads of the survey have it. Its drop does not
  // depend on the subnasale's level, so it enters the same closure.
  let measured: P2 | undefined;
  if (head.upperFacialHeight !== undefined && head.upperLipHeight !== undefined) {
    const upper: number = head.upperFacialHeight;
    const lip: number = head.upperLipHeight;
    if (upper < Math.abs(nose - lip) || upper > nose + lip)
      throw new Error("The measured stomion chords cannot intersect");
    const projection: number =
      (nose * nose + lip * lip - upper * upper) / (2 * nose);
    const behind: number = Math.sqrt(
      Math.max(0, (lip - projection) * (lip + projection)),
    );
    const drop: number = (behind * snx - projection * noseRise) / nose;
    if (drop <= 0)
      throw new Error("The measured stomion must lie below subnasale");
    measured = [snx - (behind * noseRise + projection * snx) / nose, drop];
  }

  // The chin's circular turn puts the gnathion one sagitta behind the pogonion
  // and above the menton. With a measured pogonion height that sagitta is
  // constant; else it varies linearly with the lower facial height.
  const lipShare: number = share("stomion", "subnasale", "menton", 1);
  const chin: number = 1 - share("promenton", "stomion", "menton", 1);
  const turnHeight: number | undefined = head.pogonionAboveMenton;
  const slope: number = turnHeight === undefined
    ? SAGITTA * chin * (measured === undefined ? 1 - lipShare : 1)
    : 0;
  const sagitta: number = SAGITTA *
    (turnHeight ??
    -chin * (measured?.[1] ??
    0));
  const offset: number = sagitta - pgx;
  const rise: number = noseRise - sagitta;
  const a: number = slope * slope + (1 - slope) ** 2;
  const b: number = 2 * (offset * slope + rise * (1 - slope));
  const c: number = offset * offset + rise * rise - face * face;
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant < 0)
    throw new Error(
      "Head face height cannot span its generating nasion and gnathion",
    );
  const root: number = Math.sqrt(discriminant);
  const lower: number = b >= 0 ? (-2 * c) / (b + root) : (-b + root) / (2 * a);
  const sn: number = menton + lower;
  const n: number = sn + noseRise;
  const sto: number = sn - (measured?.[1] ?? lipShare * lower);
  const turn: number = turnHeight ?? chin * (sto - menton);
  const pg: number = menton + turn;
  const g: number = n + (head.glabellaAboveNasion ??
    -share("glabella", "sellion", "menton", 1) * (n - menton));
  return { gx, snx, pgx, noseRise, menton, turn, pg, sto, sn, n, g, measured };
}

/** A landmark's forward place and height. */
type P2 = [number, number];

/** A landmark of the survey's mean heads. */
type Landmark = Exclude<keyof (typeof HUMAN_HEADBOARD_MEANS)[0], "headLength" | "infraorbitaleAhead">;
