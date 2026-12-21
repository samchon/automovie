import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometryNaturalSpline,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadCorrections,
  IAutoMovieHumanHeadEyeOpening,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadNeck,
  IAutoMovieHumanHeadPrior,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";
import type { IHumanHeadLayout } from "../head-layout/IHumanHeadLayout";
import type { IHumanTragionFrame } from "../head-layout/IHumanTragionFrame";
import { humanHeadMathCrownShare } from "../head-math/humanHeadMathCrownShare";
import { HUMAN_HEAD_NOSE_NOSE } from "../head-nose/HUMAN_HEAD_NOSE_NOSE";
import { HUMAN_HEAD_LANDMARKS_NONE } from "./HUMAN_HEAD_LANDMARKS_NONE";
import { humanHeadGonion } from "./humanHeadGonion";
import { humanHeadTragionDepth } from "./humanHeadTragionDepth";

/**
 * The person's landmarks, stations and sizes from the neck ring and the
 * inputs, before any view part, loft or skin join is constructed.
 */
export function humanHeadLandmarksLayout(
  compiled: IAutoMovieHumanHeadCompiled,
  inputs: Pick<IAutoMovieHumanHeadInputs, "head" | "height" | "sex" | "fat">,
  neck: IAutoMovieHumanHeadNeck,
  scale: number,
  fix: IAutoMovieHumanHeadCorrections = HUMAN_HEAD_LANDMARKS_NONE,
): IHumanHeadLayout {
  const prior: IAutoMovieHumanHeadPrior.IPrior = compiled.prior;
  const r: IAutoMovieHumanHeadPrior.IRatios = prior.ratios;
  const f: IAutoMovieHumanHeadPrior.IFace = prior.face;
  const p: IAutoMovieHumanHeadPrior.IProfile = prior.profile;
  const fr: IAutoMovieHumanHeadPrior.IFrame = prior.frame;
  const k: number = scale;
  const head: IAutoMovieHumanHeadIdentity = inputs.head;
  const y0: number = neck.level;
  const menton: number = (inputs.height - head.height) * k;
  const vertex: number = menton + head.height * k;
  const FH: number = head.faceHeight * k;
  const NH: number = head.face.nose.height * k;
  const NP: number = head.face.nose.protrusion * k;
  const L: number = head.length * k;
  const B: number = (head.length * head.cephalicIndex * k) / 100;
  // Published millimetres of the norms, at this face's size.
  const q: number = FH / p.unit;
  const centre: number = neck.x + r.forward * neck.radius;
  const gx: number = centre + L / 2;
  // The prior's millimetres scale with facial height. Observed Frankfort
  // offsets are already individual measurements and need only the unit map.
  const nx: number = gx - (head.glabellaAheadOfNasion === undefined
    ? p.nasion * q : head.glabellaAheadOfNasion * k);
  const snx: number = gx + (head.subnasaleAheadOfGlabella === undefined
    ? p.subnasale * q : head.subnasaleAheadOfGlabella * k);
  const pgx: number = gx + (head.pogonionAheadOfGlabella === undefined
    ? p.pogonion * q : head.pogonionAheadOfGlabella * k);
  const fissure: number =
    ((head.face.eyePair.left.palpebralFissureHeight +
      head.face.eyePair.right.palpebralFissureHeight) *
      k) /
    2;

  // The vertical chain: the nasion stands the face height from the
  // gnathion, the chin's turn at 45 degrees between the pogonion and the
  // menton; the subnasale the nasal height under the nasion. Two chords
  // locate stomion. A single chord does not resolve its sagittal direction.
  // Close the same two Euclidean chords algebraically. An eight-step
  // fixed point updated n after sn and left n-sn one iteration behind.
  const nasalRiseSquared: number = NH * NH - (snx - nx) ** 2;
  if (!(nasalRiseSquared > 0 && Number.isFinite(nasalRiseSquared)))
    throw new Error(
      "Head nasal height cannot span its generating sagittal endpoints",
    );
  const nasalRise: number = Math.sqrt(nasalRiseSquared);
  const nasalDy: number = nasalRise - fix.subnasale;
  // Derived: project Sn-Sto on Sn-N by the law of cosines and take the
  // anterior circle intersection. Its vertical drop is independent of the
  // absolute Sn level and can therefore enter the same chin closure.
  let measuredDrop: number | undefined;
  let measuredX: number | undefined;
  if (head.upperFacialHeight !== undefined && head.upperLipHeight !== undefined) {
    const base: number = fix.subnasale === 0
      ? NH
      : Math.hypot(nx - snx, nasalDy);
    const upper: number = head.upperFacialHeight * k;
    const lip: number = head.upperLipHeight * k;
    if (!(base > 0 && Math.abs(base - lip) <= upper && upper <= base + lip))
      throw new Error("The measured stomion chords cannot intersect");
    const projection: number = (base * base + lip * lip -
      upper * upper) /
      (2 *
      base);
    const anterior: number = Math.sqrt(
      Math.max(0, (lip - projection) * (lip + projection)),
    );
    measuredDrop = (anterior * (nx - snx) - projection * nasalDy) / base;
    measuredX = snx + (projection * (nx - snx) + anterior * nasalDy) / base;
    if (!(measuredDrop > 0 && Number.isFinite(measuredX)))
      throw new Error("The measured stomion must lie below subnasale");
  }
  // Derived: the circular chin's 45-degree point lies one sagitta behind
  // Pg and above Me. With a measured Pg height this sagitta is constant,
  // otherwise it varies linearly with the lower facial height.
  const turnHeight: number | undefined = head.pogonionAboveMenton === undefined
    ? undefined
    : head.pogonionAboveMenton * k;
  const chinShare: number = turnHeight === undefined
    ? (1 - Math.SQRT1_2) * p.chin * (measuredDrop === undefined ? 1 - p.lip : 1)
    : 0;
  const sagitta: number = (1 - Math.SQRT1_2) *
    (turnHeight ?? -p.chin * (measuredDrop ?? 0));
  const offset: number = nx - pgx + sagitta;
  const rise: number = nasalDy - fix.nasion - sagitta;
  const a: number = chinShare * chinShare + (1 - chinShare) ** 2;
  const b: number = 2 * (offset * chinShare + rise * (1 - chinShare));
  const c: number = offset * offset + rise * rise - FH * FH;
  const discriminant: number = b * b - 4 * a * c;
  if (!(discriminant >= 0 && Number.isFinite(discriminant)))
    throw new Error(
      "Head face height cannot span its generating nasion and gnathion",
    );
  const root: number = Math.sqrt(discriminant);
  const lower: number =
    b >= 0 ? (-2 * c) / (b + root) : (-b + root) / (2 * a);
  const sn: number = menton + lower;
  const n: number = sn + nasalRise - fix.subnasale;
  const sto: number = sn - (measuredDrop ?? p.lip * (sn - menton));
  const pg: number = menton + (turnHeight ?? p.chin * (sto - menton));
  const eye: number = n - fissure / 2;
  const browRise: number = head.glabellaAboveNasion === undefined
    ? p.glabella * FH
    : head.glabellaAboveNasion * k;
  const g: number = n + browRise;
  if (!(g > n && vertex > g && L > browRise && pg >= menton && sto > pg))
    throw new Error("The sagittal profile requires ordered facial stations");

  // The pronasale: the protrusion from the subnasale, its direction closing
  // the nasal triangle. A measured bridge replaces the prior ratio.
  const bridge: number = head.nasalBridgeLength === undefined
    ? p.bridge * NH
    : head.nasalBridgeLength * k;
  if (!(bridge > Math.abs(NH - NP) && bridge < NH + NP))
    throw new Error("The nasal bridge cannot form a nondegenerate nasal triangle");
  const apex: number = Math.acos(
    Math.max(
      -1,
      Math.min(1, (NH * NH + NP * NP - bridge * bridge) / (2 * NH * NP)),
    ),
  );
  const up: number = Math.atan2(n - sn, nx - snx);
  const prn: P2 = [
    snx + NP * Math.cos(up - apex),
    sn + NP * Math.sin(up - apex),
  ];

  // Signed distances describe the border sites, never the bulk of the lips.
  const upperLip: number = head.face.mouth.upperVermilionHeight * k;
  const lowerLip: number = head.face.mouth.lowerVermilionHeight * k;
  if (sn <= pg)
    throw new Error(
      "The lip material direction requires subnasale above pogonion",
    );
  const span: number = Math.hypot(snx - pgx, sn - pg);
  const tangent: P2 = [(snx - pgx) / span, (sn - pg) / span];
  // Derived. With both border offsets and no measured Sto chord, the
  // straight continuation of Ls-Sto into Sto-Li divides the signed normal
  // offset in the same ratio as the two vermilion lengths. At fixed Sto
  // height an X displacement projects onto that normal by tangent.y.
  const inferred: number = measuredX === undefined &&
    head.upperLipProtrusion !== undefined && head.lowerLipProtrusion !== undefined
    ? k * (lowerLip * head.upperLipProtrusion + upperLip * head.lowerLipProtrusion) /
      (upperLip + lowerLip)
    : 0;
  const stoPoint: P2 = [
    measuredX ?? snx + ((pgx - snx) * (sn - sto)) / (sn - pg) + inferred / tangent[1],
    sto,
  ];
  const stoNormal: number = measuredX === undefined
    ? inferred
    : (measuredX - snx) * tangent[1] - (sto - sn) * tangent[0];
  // Derived: the change in signed distance from Sn-Pg consumes
  // one leg of the fixed vermilion chord. The other leg points toward the
  // corresponding border along Sn-Pg. Preserve the unobserved direction.
  function border(height: number, sign: 1 | -1, observed?: number): P2 {
    const normal: number = observed === undefined
      ? 0
      : observed * k - stoNormal;
    if (!(Math.abs(normal) < height))
      throw new Error("Lip protrusion cannot span the vermilion chord");
    const along: number = sign * (normal === 0
      ? height : Math.sqrt((height - normal) * (height + normal)));
    return [
      stoPoint[0] + along * tangent[0] + normal * tangent[1],
      sto + along * tangent[1] - normal * tangent[0],
    ];
  }
  const ls: P2 = border(upperLip, 1, head.upperLipProtrusion);
  const li: P2 = border(lowerLip, -1, head.lowerLipProtrusion);
  if (!(pg < li[1] && li[1] < sto && sto < ls[1] && ls[1] < sn))
    throw new Error(
      "The public vermilion chords leave the lower and upper lip material spans",
    );
  const turn: number = pg - menton;
  const contourGn: P2 = [
    pgx - (1 - Math.SQRT1_2) * turn,
    menton + (1 - Math.SQRT1_2) * turn,
  ];

  // The midline profile: the vault's ellipse about the glabella's height,
  // continued under it by its own curvature, plus a natural spline of the
  // landmarks' departures from it; nothing above the forehead.
  const top: number = vertex - g;
  function ellipse(y: number): number {
    return centre + (L / 2) * humanHeadMathCrownShare(y, g, top);
  }
  // `[height, forward place]` of each landmark of the profile.
  const profileSites: P2[] = [
    [menton, pgx - turn],
    [contourGn[1], contourGn[0]],
    [pg, pgx],
    [li[1], li[0]],
    [sto, stoPoint[0]],
    [ls[1], ls[0]],
    [sn, snx],
    [n, nx],
    [g, gx],
    [g + 0.35 * top, ellipse(g + 0.35 * top)],
    [g + 0.7 * top, ellipse(g + 0.7 * top)],
    [vertex, ellipse(vertex)],
  ];
  const knots: P2[] = profileSites.filter(
    (point: P2, i: number, all: P2[]): boolean =>
      i === 0 || point[0] !== all[i - 1]![0],
  );
  const profile: IAutoMovieNaturalCubicSpline =
    AutoMovieGeometryNaturalSpline.create(
      knots.map((p2: P2): number => p2[0]),
      knots.map((p2: P2): number => p2[1] - ellipse(p2[0])),
    );
  function along(y: number): number {
    return ellipse(y) + AutoMovieGeometryNaturalSpline.evaluate(profile, y);
  }

  // Beside the midline: the tragion the upper facial depth behind the
  // nasion at the cranial base's half width; the zygion on the arch in
  // front of it; the frontotemporale on the forehead; the gonion on the
  // mandibular plane where it meets the ascending ramus.
  const tragionY: number = head.tragionTopOfHead === undefined
    ? eye - fr.tragionDrop * FH
    : vertex - head.tragionTopOfHead * k;
  const half: number = head.bitragionBreadth === undefined
    ? (fr.base * B) / 2
    : (head.bitragionBreadth * k) / 2;
  const chord: number = head.tragionNasionDepth === undefined
    ? fr.tragion * L
    : head.tragionNasionDepth * k;
  if (!(half > 0 && chord > half && tragionY < vertex && tragionY > menton))
    throw new Error("Tragion measurements do not fit the head frame");
  const tragionFrame: IHumanTragionFrame = {
    halfBreadth: half,
    measuredBreadth: head.bitragionBreadth !== undefined,
    sagittalSquared: chord * chord - half * half,
    arch: fr.arch,
  };
  const depth: number = humanHeadTragionDepth(tragionFrame, n - tragionY);
  const tragion: P2 = [nx - depth, tragionY];
  const zygion: P2 = [tragion[0] + fr.arch * depth, eye - fr.zygion * FH];
  const frontal: P2 = [gx - fr.frontal * L, g];
  const gonion: P2 = humanHeadGonion(
    [pgx - turn, menton],
    tragion,
    prior.mandible,
    inputs.sex,
  );

  function opening(e: PublicEye): IAutoMovieHumanHeadEyeOpening {
    const inner: number = (head.face.intercanthalWidth * k) / 2;
    const length: number = e.palpebralFissureLength * k;
    return {
      place: inner + length / 2,
      length,
      height: e.palpebralFissureHeight * k,
      inner,
      span: length / 2,
      pupilHeight: eye,
    };
  }
  const lead: number = prn[0] - along(prn[1]);
  // The ball and the ridge meet at the tip by a soft maximum, which stands
  // out of the lead by the ridge's share there.
  const ridge: number = AutoMovieGeometryNaturalSpline.evaluate(
    compiled.profile,
    0,
  );
  const tipUnion: number =
    AutoMovieGeometryMath.pow(
      AutoMovieGeometryMath.pow(ridge, HUMAN_HEAD_NOSE_NOSE) + 1,
      1 / HUMAN_HEAD_NOSE_NOSE,
    );
  const plan: IHumanHeadLayout = {
    mandibularAngles: prior.mandible,
    tragionFrame,
    scale: k,
    sex: inputs.sex,
    fat: inputs.fat,
    y0,
    neck,
    menton,
    stomion: sto,
    subnasale: sn,
    tip: prn[1],
    nasion: n,
    eye,
    vertex,
    centre,
    length: L,
    breadth: B,
    faceHeight: FH,
    faceWidth: (head.faceWidth * k) / 2 + fix.zygion,
    mandibularWidth: (head.mandibularWidth * k) / 2 + fix.gonion,
    frontalWidth: (head.minimumFrontalWidth * k) / 2,
    vault: 2,
    tape: head.circumference * k + fix.tape,
    reach:
      Math.sqrt(Math.max(1, L * L - browRise ** 2)) -
      L / 2 +
      fix.occiput,
    noseWidth: (head.face.nose.width * k) / 2 + fix.ala,
    border: menton + fix.menton,
    noseLead: (fix.lead * Math.max(1, lead)) / tipUnion,
    mouthWidth: (head.face.mouth.width * k) / 2,
    upperLip,
    lowerLip,
    // Separate normal bulk priors; these neither orient the public chord
    // nor calibrate an individual's outermost lip to the clinical mean.
    lips: { upper: p.lips.upper * q, lower: p.lips.lower * q },
    gap: f.gape * head.mouthOpening * k,
    joint: f.joint * head.mandibularLaterotrusion * k,
    left: opening(head.face.eyePair.left),
    right: opening(head.face.eyePair.right),
    station: AutoMovieGeometryNaturalSpline.create(
      [y0, menton, sn, eye, vertex],
      [0, 1, 2, 3, 4],
    ),
    // The nasolabial angle is the columella's rise plus the right angle less
    // the upper lip's forward lean, from the subnasale to labrale superius.
    columella:
      ((f.nasolabial[0]! + f.nasolabial[1]! * inputs.sex - 90) * Math.PI) /
        180 +
      Math.atan2(ls[0] - snx, sn - ls[1]),
    // The nose's base turns into the lip over the nose's own blend width:
    // its height is the protrusion from the subnasale to the pronasale, its
    // least half extent across the base one side's alar half width, the
    // columella to the ala (a quarter of al-al). The layers follow this
    // turn (`AutoMovieHumanHeadStationDensity`), not the turn the layers.
    round: humanSeamUnionWidth(
      Math.hypot(prn[0] - snx, prn[1] - sn),
      ((head.face.nose.width * k) / 2 + fix.ala) / 2,
    ),
    landmarks: {
      glabella: [gx, g],
      nasion: [nx, n],
      pronasale: prn,
      subnasale: [snx, sn],
      stomion: stoPoint,
      labraleSuperius: ls,
      labraleInferius: li,
      pogonion: [pgx, pg],
      menton: [pgx - turn, menton],
      gnathion: contourGn,
      tragion,
      zygion,
      frontal,
      gonion,
      occiput: n,
    },
    profile,
  };
  canthi(plan, prior.face);
  return plan;
}

/**
 * A positive span and translation preserve the lateral extrema. Locate
 * both once on the normalized margin, then solve each 3D chord by removing
 * its fixed sagittal and vertical components.
 */
function canthi(
  plan: IHumanHeadLayout,
  face: IAutoMovieHumanHeadPrior.IFace,
): void {
  function series(h: readonly number[], t: number): number {
    return (
      h[0]! * Math.cos(t) +
      h[1]! * Math.sin(t) +
      h[2]! * Math.cos(2 * t) +
      h[3]! * Math.sin(2 * t) +
      h[4]! * Math.cos(3 * t) +
      h[5]! * Math.sin(3 * t)
    );
  }
  let lo: number = Infinity;
  let hi: number = -Infinity;
  let inner: number = 0;
  let outer: number = 0;
  const step: number = (2 * Math.PI) / 720;
  const z: readonly number[] = face.margin[2]!;
  for (let i: number = 0; i < 720; i++) {
    const t: number = step * i;
    const value: number = series(z, t);
    if (value < lo) {
      lo = value;
      inner = t;
    }
    if (value > hi) {
      hi = value;
      outer = t;
    }
  }
  // The grid separates the extrema. Solve the lateral derivative on the
  // neighbouring phases so the contacts lie on the continuous margin.
  const dz: number[] = [
    z[1]!,
    -z[0]!,
    2 * z[3]!,
    -2 * z[2]!,
    3 * z[5]!,
    -3 * z[4]!,
  ];
  const tolerance: number = 32 * Number.EPSILON * (hi - lo);
  function stationary(t: number): number {
    const result: number | null = AutoMovieGeometryIllinois.root(
      (phase: number): number => series(dz, phase),
      t - step,
      t + step,
      tolerance,
      64,
    );
    if (result === null) throw new Error("Unresolved lateral lid extremum");
    return result;
  }
  inner = stationary(inner);
  outer = stationary(outer);
  lo = series(z, inner);
  hi = series(z, outer);
  // The pupil lies on the globe axis, at zero lateral offset from place.
  // Its two intersections with the normalized margin survive both scaling
  // and reflection. Their vertical separation need not be two amplitudes.
  if (!(lo < 0 && hi > 0))
    throw new Error("The lid margin must straddle the pupil");
  const start: number = Math.min(inner, outer);
  const end: number = Math.max(inner, outer);
  function crossing(a: number, b: number): number {
    const phase: number | null = AutoMovieGeometryIllinois.root(
      (t: number): number => series(z, t),
      a,
      b,
      tolerance,
      64,
    );
    if (phase === null) throw new Error("Unresolved pupil crossing");
    return phase;
  }
  const first: number = crossing(start, end);
  const second: number = crossing(end, start + 2 * Math.PI);
  const a: number = series(face.margin[1]!, first);
  const b: number = series(face.margin[1]!, second);
  const opening: number = Math.abs(a - b);
  if (!(opening > 0))
    throw new Error("The lid margin has no vertical opening at the pupil");
  if (!(face.marginRatio > 0 && Number.isFinite(face.marginRatio)))
    throw new Error("The lower to upper lid distance ratio must be positive and finite");
  // The Fourier origin need not bisect the two pupil crossings.
  const pupil: number = Math.max(a, b) - opening / (1 + face.marginRatio);
  const dx: number = plan.scale *
    (series(face.margin[0]!, outer) -
    series(face.margin[0]!, inner));
  const dy: number = series(face.margin[1]!, outer) -
    series(face.margin[1]!, inner);
  for (const side of ["left", "right"] as const) {
    const eye: IAutoMovieHumanHeadEyeOpening = plan[side];
    eye.verticalSpan = eye.height / opening;
    eye.pupilHeight = plan.eye + pupil * eye.verticalSpan;
    const fixed: number = Math.hypot(dx, dy * eye.verticalSpan);
    if (!(eye.length > fixed && hi > lo))
      throw new Error("Fissure length cannot span the lid margin's fixed chord components");
    eye.span =
      Math.sqrt((eye.length - fixed) * (eye.length + fixed)) / (hi -
      lo);
    eye.place = eye.inner - lo * eye.span;
    eye.canthalPhases = side === "left" ? [inner, outer] : [-inner, -outer];
    eye.pupilPhases = side === "left" ? [first, second] : [-first, -second];
  }
}

/**
 * A point of a section.
 */
type P2 = [number, number];

/**
 * The public eye.
 */
type PublicEye = IAutoMovieHumanHeadIdentity["face"]["eyePair"]["left"];
