import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_HEAD_ANATOMY_FACE } from "../head-anatomy/HUMAN_HEAD_ANATOMY_FACE";
import { humanHeadArcsTragionDrop } from "../head-arcs/humanHeadArcsTragionDrop";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import type { HumanHeadboardLandmark } from "../head-prior/HumanHeadboardLandmark";
import { shareHumanHeadboard } from "../head-prior/shareHumanHeadboard";
import type { IHumanHeadMidline } from "./IHumanHeadMidline";
import { humanBitragionBreadth } from "./humanBitragionBreadth";
import { humanHeadNasionDepth } from "./humanHeadNasionDepth";

/**
 * Close the midline of a person's face from their own chords. An offset they
 * leave open takes the chord from the tragion where that one was measured, and
 * else the survey's mean head of their sex.
 *
 * @param measures The person's sex and stature, mm.
 * @param head Resolved head measures, mm.
 * @returns Places forward of the nasion and heights over the floor, mm.
 */
export function humanHeadMidlineOf(
  measures: Pick<IAutoMovieHumanBodyMeasures, "sex" | "stature">, head: IAutoMovieHumanHeadIdentity,
): IHumanHeadMidline {
  const own: 0 | 1 = measures.sex === "female" ? 0 : 1;
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[own];
  /** Mean distance of `a` ahead of `b`, at this head's length. */
  function ahead(a: HumanHeadboardLandmark, b: HumanHeadboardLandmark): number {
    return ((mean[a][0] -
      mean[b][0]) *
      head.length) /
      HUMAN_MEASURE_TABLE[measures.sex].headLength[0]!;
  }

  // The survey of the head's depths names the sellion, the deepest point of the nose root, and none names the nasion with it.
  // Another one names the nasion. Both name the subnasale, so the heights between nose and brow count from there, by the nose's own.
  const [meanNose, meanAhead]: [number, number] = [
    HUMAN_HEAD_ANATOMY_FACE.noseHeight.mean[own],
    mean.subnasale[0] - mean.sellion[0],
  ];
  const meanRise: number = Math.sqrt(
    (meanNose - meanAhead) * (meanNose + meanAhead),
  );
  // From the sellion to the glabella the skin comes forward in one round, and the nasion lies on the way.
  const hollow: number = U.smoothstepBetween(
    mean.subnasale[1] - mean.sellion[1],
    mean.subnasale[1] - mean.glabella[1],
    meanRise,
  );

  // Forward places from the nasion on.
  const menton: number = measures.stature - head.height;
  const gx: number = head.glabellaAheadOfNasion ??
    (1 -
    hollow) * ahead("glabella", "sellion");
  let snx: number = gx +
    (head.subnasaleAheadOfGlabella ??
    ahead("subnasale", "glabella"));
  let pgx: number = gx +
    (head.pogonionAheadOfGlabella ??
    ahead("promenton", "glabella"));
  const { tragionSubnasaleDepth: middle, tragionGnathionDepth: bottom }: IAutoMovieHumanHeadIdentity = head;
  if (
    (middle !== undefined &&
    head.subnasaleAheadOfGlabella === undefined) ||
    (bottom !== undefined &&
    head.pogonionAheadOfGlabella === undefined)
  ) {
    const half: number = humanBitragionBreadth(measures.sex, head) / 2;
    const ear: number = measures.stature -
      humanHeadArcsTragionDrop(head, measures.sex);
    /** Way from the tragion to a point forward of the nasion. */
    const way = (n: number, forward: number, height: number): number =>
      AutoMovieGeometryMath.hypot(
        half,
        humanHeadNasionDepth(measures.sex, head, n - ear) + forward,
        height - ear,
      );
    const find = (miss: (forward: number) => number, usual: number): number => {
      const [least, most]: [number, number] = [
        usual - ASIDE * head.faceHeight,
        usual + ASIDE * head.faceHeight,
      ];
      if (miss(least) > 0 || miss(most) < 0)
        throw new Error("Tragion measurements do not fit the head frame");
      return AutoMovieGeometryMath.bracketedRoot(miss, least, most, EXACT);
    };
    const [nose, chin]: [number, number] = [snx, pgx];
    // The place of the chin decides how high the face stands over it, so it is found for each place of the subnasale.
    const chinOf = (forward: number): number => bottom === undefined || head.pogonionAheadOfGlabella !== undefined
      ? chin
      : find((back) => {
          const { n, turn } = close(head, mean, menton, forward, back);
          return way(n, back - turn, menton) - bottom;
        }, chin);
    if (middle !== undefined && head.subnasaleAheadOfGlabella === undefined)
      snx = find((forward) => {
        const { n, sn } = close(head, mean, menton, forward, chinOf(forward));
        return way(n, forward, sn) - middle;
      }, nose);
    pgx = chinOf(snx);
  }
  const chain: IChain = close(head, mean, menton, snx, pgx);
  const { noseRise, sn, n } = chain;
  function over(p: HumanHeadboardLandmark): number {
    return sn + (mean.subnasale[1] - mean[p][1]) / meanRise * noseRise;
  }
  const g: number = head.glabellaAboveNasion === undefined
    ? over("glabella")
    : n + head.glabellaAboveNasion;
  const corner: number = head.exocanthionBelowNasion === undefined
    ? over("ectocanthus")
    : n - head.exocanthionBelowNasion;
  return {
    ...chain,
    gx,
    rx: -hollow * ahead("glabella", "sellion"),
    snx,
    pgx,
    menton,
    pg: menton + chain.turn,
    corner,
    root: over("sellion"),
    g,
  };
}
/** How far a place that a chord from the tragion sets may lie from that of the mean head, as a share of the face height. */
const ASIDE: number = 0.3;

/** Millimetres to which it is found. */
const EXACT: number = 1e-9;

/** Heights of a face over its menton that its own chords give. */
type IChain = Pick<IHumanHeadMidline, "noseRise" | "turn" | "sto" | "sn" | "n" | "measured">;

/**
 * Close the heights of the midline for one place of the subnasale and one of the pogonion.
 *
 * The nasion stands the face height from the menton, the
 * subnasale the nasal height under the nasion. The survey of the face height ends it at the
 * lowest point of the chin and calls that gnathion: less its nose it leaves 63.9 and 70.6 mm for
 * the lower face, where the survey that names the menton has 64.8 and 70.1.
 */
function close(
  head: IAutoMovieHumanHeadIdentity, mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1], menton: number, snx: number, pgx: number,
): IChain {
  const face: number = head.faceHeight;
  const nose: number = head.face.nose.height;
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

  // The chin's circular turn puts the menton one radius behind the pogonion. With a measured
  // pogonion height that radius is constant; else it varies linearly with the lower facial height.
  const lipShare: number = shareHumanHeadboard(
    mean,
    "stomion",
    "subnasale",
    "menton",
    1,
  );
  const chin: number = 1 -
    shareHumanHeadboard(mean, "promenton", "stomion", "menton", 1);
  const turnHeight: number | undefined = head.pogonionAboveMenton;
  const slope: number = turnHeight === undefined
    ? chin * (measured === undefined ? 1 - lipShare : 1)
    : 0;
  const offset: number = (turnHeight ?? -chin * (measured?.[1] ?? 0)) - pgx;
  const a: number = slope * slope + 1;
  const b: number = 2 * (offset * slope + noseRise);
  const c: number = offset * offset + noseRise * noseRise - face * face;
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant < 0)
    throw new Error(
      "Head face height cannot span its generating nasion and menton",
    );
  const root: number = Math.sqrt(discriminant);
  const lower: number = b >= 0 ? (-2 * c) / (b + root) : (-b + root) / (2 * a);
  const sn: number = menton + lower;
  const sto: number = sn - (measured?.[1] ?? lipShare * lower);
  return {
    noseRise,
    turn: turnHeight ?? chin * (sto - menton),
    sto,
    sn,
    n: sn + noseRise,
    measured,
  };
}

/** A landmark's forward place and height. */
type P2 = [number, number];
