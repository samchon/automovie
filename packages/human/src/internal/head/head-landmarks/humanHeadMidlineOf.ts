import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_HEAD_ANATOMY_FACE } from "../head-anatomy/HUMAN_HEAD_ANATOMY_FACE";
import { shareHumanHeadMean } from "../head-anatomy/shareHumanHeadMean";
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
  const hollow: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    mean.subnasale[1] - mean.sellion[1],
    mean.subnasale[1] - mean.glabella[1],
    meanRise,
  );

  // Forward places from the nasion on.
  const menton: number = measures.stature - head.height;
  const upperOffset: number = head.upperLipProtrusion ??
    shareHumanHeadMean(measures.sex, "upperLipProtrusion", "faceHeight") * head.faceHeight;
  const lowerOffset: number = head.lowerLipProtrusion ??
    shareHumanHeadMean(measures.sex, "lowerLipProtrusion", "faceHeight") * head.faceHeight;
  const profile = (sn: number, pg: number): IChain =>
    close(head, mean, menton, sn, pg, upperOffset, lowerOffset);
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
  const middleDepth: number | undefined = head.subnasaleAheadOfGlabella === undefined
    ? middle
    : undefined;
  const bottomDepth: number | undefined = head.pogonionAheadOfGlabella === undefined
    ? bottom
    : undefined;
  if (middleDepth !== undefined || bottomDepth !== undefined) {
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
    const span: number = ASIDE * head.faceHeight;
    const find = (miss: (forward: number) => number, usual: number): number => {
      const [least, most]: [number, number] = [usual - span, usual + span];
      const low: number = miss(least);
      const high: number = miss(most);
      if (low > 0 || high < 0)
        throw new Error("Tragion measurements do not fit the head frame");
      return AutoMovieGeometryMath.bracketedRoot(
        (forward) => forward === least ? low : forward === most ? high : miss(forward),
        least,
        most,
        EXACT,
      );
    };
    const [noseUsual, chinUsual]: [number, number] = [snx, pgx];
    if (bottomDepth !== undefined) {
      // Tragion and menton are fixed in the midplane, so nasion is the
      // closed-form upper intersection of the tragion-nasion and face-height circles.
      const nasionChord: number = head.tragionNasionDepth ??
        shareHumanHeadMean(measures.sex, "tragionNasionDepth", "headLength") * head.length;
      const rn2: number = (nasionChord - half) * (nasionChord + half);
      const rm2: number = (bottomDepth - half) * (bottomDepth + half);
      const dy: number = menton - ear;
      const xm2: number = rm2 - dy * dy;
      if (half <= 0 || rn2 <= 0 || rm2 <= 0 || xm2 <= 0)
        throw new Error("Tragion measurements do not fit the head frame");
      const xm: number = Math.sqrt(xm2);
      const dtm: number = Math.sqrt(rm2);
      const face: number = head.faceHeight;
      const a: number = (rn2 - face * face + rm2) / (2 * dtm);
      const h2: number = rn2 - a * a;
      if (h2 <= 0)
        throw new Error("Tragion measurements do not fit the head frame");
      const h: number = Math.sqrt(h2);
      const dn: number = (a * xm - h * dy) / dtm;
      const n: number = ear + (a * dy + h * xm) / dtm;
      if (dn <= 0 || n <= menton)
        throw new Error("Tragion measurements do not fit the head frame");
      if (middleDepth !== undefined) {
        // Subnasale is the closed-form lower intersection of the tragion-subnasale
        // and nasal-height circles about tragion and nasion.
        const rsn2: number = (middleDepth - half) * (middleDepth + half);
        const nose: number = head.face.nose.height;
        if (rsn2 <= 0)
          throw new Error("Tragion measurements do not fit the head frame");
        const dnSpan: number = Math.sqrt(rn2);
        const a2: number = (rsn2 - nose * nose + rn2) / (2 * dnSpan);
        const h22: number = rsn2 - a2 * a2;
        if (h22 <= 0)
          throw new Error("Tragion measurements do not fit the head frame");
        const h2s: number = Math.sqrt(h22);
        const ny: number = n - ear;
        const xsn: number = (a2 * dn + h2s * ny) / dnSpan;
        const snY: number = ear + (a2 * ny - h2s * dn) / dnSpan;
        snx = xsn - dn;
        if (snY >= n || snY <= menton || Math.abs(snx - noseUsual) > span)
          throw new Error("Tragion measurements do not fit the head frame");
      }
      // Recover pogonion from the closed-form menton-behind-nasion offset (`pgx - turn = xm - dn`).
      const mentonAhead: number = xm - dn;
      const nose: number = head.face.nose.height;
      const noseSquared: number = nose * nose - snx * snx;
      if (noseSquared <= 0)
        throw new Error(
          "Head nasal height cannot span its generating sagittal endpoints",
        );
      const noseRise: number = Math.sqrt(noseSquared);
      const sn: number = n - noseRise;
      const lower: number = sn - menton;
      const lipShare: number = shareHumanHeadboard(
        mean,
        "stomion",
        "subnasale",
        "menton",
        1,
      );
      const chinShare: number = 1 -
        shareHumanHeadboard(mean, "promenton", "stomion", "menton", 1);
      const drop: number = measuredStomion(head, mean, snx, nose, noseRise)?.[1] ??
        lipShare * lower;
      const turn: number = head.pogonionAboveMenton ??
        chinShare * (sn - drop - menton);
      const candidate: number = mentonAhead + turn;
      if (Math.abs(candidate - chinUsual) <= span) {
        const check: IChain = profile(snx, candidate);
        pgx = Math.abs(way(check.n, candidate - check.turn, menton) - bottomDepth) <= EXACT
          ? candidate
          : find((back) => {
              const { n: foundN, turn: foundTurn } = profile(snx, back);
              return way(foundN, back - foundTurn, menton) - bottomDepth;
            }, chinUsual);
      } else {
        throw new Error("Tragion measurements do not fit the head frame");
      }
    } else if (middleDepth !== undefined) {
      snx = find((forward) => {
        const { n, sn } = profile(forward, chinUsual);
        return way(n, forward, sn) - middleDepth;
      }, noseUsual);
    }
  }
  const chain: IChain = profile(snx, pgx);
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
    upperOffset,
    lowerOffset,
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

/** Millimetres to which a searched midline offset is found: a tenth of what is seen of the skin (`HUMAN_SKIN_ACCURACY`). */
const EXACT: number = 100 * HUMAN_SKIN_ACCURACY;

/** Heights of a face over its menton that its own chords give. */
type IChain = Pick<IHumanHeadMidline, "noseRise" | "turn" | "sto" | "sn" | "n" | "measured" | "stoOffset">;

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
  upperOffset: number, lowerOffset: number,
): IChain {
  const face: number = head.faceHeight;
  const nose: number = head.face.nose.height;
  const noseSquared: number = nose * nose - snx * snx;
  if (noseSquared <= 0)
    throw new Error(
      "Head nasal height cannot span its generating sagittal endpoints",
    );
  const noseRise: number = Math.sqrt(noseSquared);

  const measured: P2 | undefined = measuredStomion(head, mean, snx, nose, noseRise);
  const { upperFacialHeight: upper, upperLipHeight: lip } = head;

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
  const { upperVermilionHeight: top, lowerVermilionHeight: bottom } = head.face.mouth;
  // A contact on the line between the borders divides their offsets like
  // the two vermilion chords. This is also the unconstrained fallback
  // when the survey direction alone would make a measured lip impossible.
  const straight: number = (bottom * upperOffset + top * lowerOffset) / (top + bottom);
  const place = (point: P2 | undefined): IChain => {
    const drop: number = point?.[1] ?? 0;
    const lower: number = lowerFace((turnHeight ?? -chin * drop) - pgx, slope, noseRise, face);
    const sn: number = menton + lower;
    const sto: number = sn - (point?.[1] ?? lipShare * lower);
    const turn: number = turnHeight ?? chin * (sto - menton);
    const up: number = sn - (menton + turn);
    const forward: number = snx - pgx;
    const stoOffset: number = point === undefined ? straight :
      ((point[0] - snx) * up + drop * forward) / AutoMovieGeometryMath.hypot(forward, up);
    return { noseRise, turn, sto, sn, n: sn + noseRise, measured: point, stoOffset };
  };
  const preferred: IChain = place(measured);
  const radius = lip ?? upper;
  if (radius === undefined || (lip !== undefined && upper !== undefined)) return preferred;
  // The projection of either border on the normal must be closer than
  // its distance from Sto. Both measured chords would fix Sto outright.
  const least: number = Math.max(upperOffset - top, lowerOffset - bottom);
  const most: number = Math.min(upperOffset + top, lowerOffset + bottom);
  if (preferred.stoOffset > least && preferred.stoOffset < most) return preferred;
  // Intersect the lower circular arc of the one chord with the line
  // through the lip borders. The chin radius changes with the drop, so
  // recompute the lower face at each abscissa, including in a tragion fit.
  const rise: number = lip === undefined ? noseRise : 0;
  const origin: number = lip === undefined ? 0 : snx;
  const reach: number = Math.sqrt((radius - rise) * (radius + rise));
  const on = (x: number): IChain => place([
    origin + x, Math.sqrt(Math.max(0, (radius - x) * (radius + x))) - rise,
  ]);
  const low: number = Math.max(least, on(-reach).stoOffset);
  const high: number = Math.min(most, on(reach).stoOffset);
  if (low >= high) return preferred;
  const target: number = straight > low && straight < high ? straight : (low + high) / 2;
  return on(AutoMovieGeometryMath.bracketedRoot((x) => on(x).stoOffset - target, -reach, reach, EXACT));
}

/** Vertical separation of Sn and Me from the nasion–menton chord and the chin's radius. */
function lowerFace(offset: number, slope: number, noseRise: number, face: number): number {
  const a: number = slope * slope + 1;
  const b: number = 2 * (offset * slope + noseRise);
  const c: number = offset * offset + noseRise * noseRise - face * face;
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant < 0)
    throw new Error(
      "Head face height cannot span its generating nasion and menton",
    );
  const root: number = Math.sqrt(discriminant);
  return b >= 0 ? (-2 * c) / (b + root) : (-b + root) / (2 * a);
}

/** Stomion offset and drop from one or two measured chords, independent of pogonion. */
function measuredStomion(
  head: IAutoMovieHumanHeadIdentity,
  mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1],
  snx: number,
  nose: number,
  noseRise: number,
): P2 | undefined {
  // Two measured chords place the stomion: its projection on the nose's height
  // by the law of cosines, behind the line from the nasion through the
  // subnasale, where both mean heads of the survey have it. Its drop does not
  // depend on the subnasale's level, so it enters the same closure.
  const { upperFacialHeight: upper, upperLipHeight: lip } = head;
  if (upper !== undefined && lip !== undefined) {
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
    return [snx - (behind * noseRise + projection * snx) / nose, drop];
  }
  if (upper !== undefined || lip !== undefined) {
    // One chord fixes the distance but leaves the direction open. Use
    // the Frankfort profile of the same survey as the lower face. Its
    // Sn–Sto line runs down and back from this person's subnasale.
    const back: number = mean.subnasale[0] - mean.stomion[0];
    const down: number = mean.stomion[1] - mean.subnasale[1];
    const length: number = AutoMovieGeometryMath.hypot(back, down);
    const retreat: number = back / length;
    const fall: number = down / length;
    let distance: number;
    if (lip !== undefined) distance = lip;
    else {
      // Intersect the ray with the circle about N. With N behind the
      // starting plane of the ray, only the farther root is positive.
      if (upper === undefined || upper <= nose)
        throw new Error("The measured stomion must lie below subnasale");
      const along: number = noseRise * fall - snx * retreat;
      const excess: number = (upper - nose) * (upper + nose);
      distance = excess / (Math.sqrt(along * along + excess) + along);
    }
    return [snx - distance * retreat, distance * fall];
  }
  return undefined;
}

/** A landmark's forward place and height. */
type P2 = [number, number];
