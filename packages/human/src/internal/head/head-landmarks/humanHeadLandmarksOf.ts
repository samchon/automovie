import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  AutoMovieHumanSexPair,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadEyeOpening,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";

import { humanHeadMathCrownShare } from "../head-math/humanHeadMathCrownShare";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { HUMAN_HEAD_PROPORTIONS } from "../head-prior/HUMAN_HEAD_PROPORTIONS";

/** Drop of a circular chin's 45-degree point under its foremost one, per radius. */
const SAGITTA: number = 1 - Math.SQRT1_2;

/**
 * Place a person's face landmarks from their own head measures.
 *
 * The person's chords close the midline exactly. An offset they leave open
 * takes the survey's mean head of their sex: forward offsets at the person's
 * head length, heights at the span between the landmarks on either side. The
 * nasion stands the upper facial depth ahead of the tragion that the head's
 * joints read, so the face and the skeleton share one frame.
 *
 * @param measures The person's sex and stature, mm.
 * @param head Resolved head measures, mm.
 * @param joints The head's tragion and eyeballs in the calibration frame, mm.
 * @returns The landmarks, the lid openings and the midline profile, mm.
 */
export function humanHeadLandmarksOf(
  measures: Pick<IAutoMovieHumanBodyMeasures, "sex" | "stature">,
  head: IAutoMovieHumanHeadIdentity,
  joints: Pick<IAutoMovieHumanSkeletonLaw.IHead, "tragion" | "eyes">,
): IAutoMovieHumanHeadLayout {
  const own: 0 | 1 = measures.sex === "female" ? 0 : 1;
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[own];
  function proportion(pair: AutoMovieHumanSexPair<number>): number {
    return pair[own];
  }
  /** Mean distance of `a` ahead of `b`, at this head's length. */
  function ahead(a: Landmark, b: Landmark): number {
    return ((mean[a][0] - mean[b][0]) * head.length) / mean.headLength;
  }
  /** Mean share of the way from `a` to `b` at which `p` stands, `0` forward or `1` down. */
  function share(p: Landmark, a: Landmark, b: Landmark, axis: 0 | 1): number {
    return (mean[p][axis] - mean[a][axis]) / (mean[b][axis] - mean[a][axis]);
  }

  const vertex: number = measures.stature;
  const menton: number = measures.stature - head.height;
  const face: number = head.faceHeight;
  const nose: number = head.face.nose.height;
  const protrusion: number = head.face.nose.protrusion;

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
  // by the law of cosines, on the anterior intersection. Its drop does not
  // depend on the subnasale's level, so it enters the same closure.
  let measured: P2 | undefined;
  if (head.upperFacialHeight !== undefined && head.upperLipHeight !== undefined) {
    const upper: number = head.upperFacialHeight;
    const lip: number = head.upperLipHeight;
    if (upper < Math.abs(nose - lip) || upper > nose + lip)
      throw new Error("The measured stomion chords cannot intersect");
    const projection: number =
      (nose * nose + lip * lip - upper * upper) / (2 * nose);
    const anterior: number = Math.sqrt(
      Math.max(0, (lip - projection) * (lip + projection)),
    );
    const drop: number = -(anterior * snx + projection * noseRise) / nose;
    if (drop <= 0)
      throw new Error("The measured stomion must lie below subnasale");
    measured = [snx + (anterior * noseRise - projection * snx) / nose, drop];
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
  const sagitta: number = SAGITTA * (turnHeight ?? -chin * (measured?.[1] ?? 0));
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
  if (g <= n || vertex <= g || pg < menton || sto <= pg || sn <= sto)
    throw new Error("The sagittal profile requires ordered facial stations");

  // The pronasale closes the nasal triangle ahead of the nose's height.
  const bridge: number = head.nasalBridgeLength ??
    proportion(HUMAN_HEAD_PROPORTIONS.nasalBridge) * nose;
  if (bridge <= Math.abs(nose - protrusion) || bridge >= nose + protrusion)
    throw new Error("The nasal bridge cannot form a nondegenerate nasal triangle");
  // Rounding may carry the cosine of a nearly flat triangle past one.
  const direction: number = Math.atan2(noseRise, -snx) - Math.acos(
    Math.max(-1, Math.min(1,
      (nose * nose + protrusion * protrusion - bridge * bridge) /
        (2 * nose * protrusion))),
  );
  const prn: P2 = [
    snx + protrusion * Math.cos(direction),
    sn + protrusion * Math.sin(direction),
  ];

  // Signed distances ahead of the line from subnasale to pogonion.
  const span: number = Math.hypot(snx - pgx, sn - pg);
  const tangent: P2 = [(snx - pgx) / span, (sn - pg) / span];
  const upperLip: number = head.face.mouth.upperVermilionHeight;
  const lowerLip: number = head.face.mouth.lowerVermilionHeight;
  const upperOffset: number = head.upperLipProtrusion ??
    proportion(HUMAN_HEAD_PROPORTIONS.upperLip) * face;
  const lowerOffset: number = head.lowerLipProtrusion ??
    proportion(HUMAN_HEAD_PROPORTIONS.lowerLip) * face;
  // Without measured chords the straight line through both borders divides
  // their offsets in the ratio of the two vermilion heights.
  const stoOffset: number = measured === undefined
    ? (lowerLip * upperOffset + upperLip * lowerOffset) / (upperLip + lowerLip)
    : (measured[0] - snx) * tangent[1] - (sto - sn) * tangent[0];
  const stomion: P2 = [
    measured?.[0] ??
      snx + (tangent[0] * (sto - sn) + stoOffset) / tangent[1],
    sto,
  ];
  /** A lip's border: the vermilion height from stomion, its own offset ahead of the line. */
  function border(height: number, sign: 1 | -1, observed: number): P2 {
    const normal: number = observed - stoOffset;
    if (Math.abs(normal) >= height)
      throw new Error("Lip protrusion cannot span the vermilion chord");
    const along: number = sign * Math.sqrt((height - normal) * (height + normal));
    return [
      stomion[0] + along * tangent[0] + normal * tangent[1],
      sto + along * tangent[1] - normal * tangent[0],
    ];
  }
  const ls: P2 = border(upperLip, 1, upperOffset);
  const li: P2 = border(lowerLip, -1, lowerOffset);
  if (li[1] <= pg || sto <= li[1] || ls[1] <= sto || sn <= ls[1])
    throw new Error(
      "The public vermilion chords leave the lower and upper lip material spans",
    );

  // The nasion's place ahead of the tragion, by the upper facial depth.
  const [tragionX, tragionY] = joints.tragion;
  const half: number = (head.bitragionBreadth ??
    (proportion(HUMAN_HEAD_PROPORTIONS.bitragion) * head.length * head.cephalicIndex) / 100) / 2;
  const chord: number = head.tragionNasionDepth ??
    proportion(HUMAN_HEAD_PROPORTIONS.tragionNasion) * head.length;
  const depthSquared: number = (chord - half) * (chord + half) - (n - tragionY) ** 2;
  if (half <= 0 || depthSquared <= 0 || tragionY >= vertex || tragionY <= menton)
    throw new Error("Tragion measurements do not fit the head frame");
  const depth: number = Math.sqrt(depthSquared);
  const nx: number = tragionX + depth;
  function placed(point: P2): P2 {
    return [nx + point[0], point[1]];
  }

  const mentonPoint: P2 = placed([pgx - turn, menton]);
  const gnathion: P2 = placed([pgx - SAGITTA * turn, menton + SAGITTA * turn]);
  const landmarks: IAutoMovieHumanHeadLayout["landmarks"] = {
    glabella: placed([gx, g]),
    nasion: [nx, n],
    pronasale: placed(prn),
    subnasale: placed([snx, sn]),
    stomion: placed(stomion),
    labraleSuperius: placed(ls),
    labraleInferius: placed(li),
    pogonion: placed([pgx, pg]),
    menton: mentonPoint,
    gnathion,
    tragion: [tragionX, tragionY],
    zygion: [
      tragionX + share("zygion", "tragion", "sellion", 0) * depth,
      tragionY - share("zygion", "tragion", "menton", 1) * (tragionY - menton),
    ],
    frontal: [
      nx + gx - ahead("glabella", "frontotemporale"),
      g + ((mean.glabella[1] - mean.frontotemporale[1]) / mean.glabella[1]) * (vertex - g),
    ],
    gonion: [
      tragionX + share("gonion", "tragion", "menton", 0) * (mentonPoint[0] - tragionX),
      tragionY - share("gonion", "tragion", "menton", 1) * (tragionY - menton),
    ],
  };

  // The midline: the vault's ellipse about the glabella's height, continued
  // under it by its own curvature, plus a natural spline of the landmarks'
  // departures from it, none above the forehead.
  const top: number = vertex - g;
  const centre: number = nx + gx - head.length / 2;
  function vault(y: number): number {
    return centre + (head.length / 2) * humanHeadMathCrownShare(y, g, top);
  }
  const sites: P2[] = [
    landmarks.menton,
    landmarks.gnathion,
    landmarks.pogonion,
    landmarks.labraleInferius,
    landmarks.stomion,
    landmarks.labraleSuperius,
    landmarks.subnasale,
    landmarks.nasion,
    landmarks.glabella,
    ...[g + 0.35 * top, g + 0.7 * top, vertex].map((y: number): P2 => [vault(y), y]),
  ].filter(
    (point: P2, i: number, all: P2[]): boolean =>
      i === 0 || point[1] !== all[i - 1]![1],
  );

  function opening(side: "left" | "right"): IAutoMovieHumanHeadEyeOpening {
    const { palpebralFissureLength, palpebralFissureHeight } = head.face.eyePair[side];
    const inner: number = head.face.intercanthalWidth / 2;
    const pupilHeight: number = joints.eyes[side].centre[1];
    const upper: number = pupilHeight +
      palpebralFissureHeight / (1 + proportion(HUMAN_HEAD_PROPORTIONS.lidMargins));
    return {
      inner,
      outer: inner + palpebralFissureLength,
      upper,
      lower: upper - palpebralFissureHeight,
      pupilHeight,
    };
  }

  return {
    vertex,
    centre,
    length: head.length,
    left: opening("left"),
    right: opening("right"),
    landmarks,
    profile: AutoMovieGeometryNaturalSpline.create(
      sites.map((point: P2): number => point[1]),
      sites.map((point: P2): number => point[0] - vault(point[1])),
    ),
  };
}

/** A landmark's forward place and height. */
type P2 = [number, number];

/** A landmark of the survey's mean heads. */
type Landmark = Exclude<keyof (typeof HUMAN_HEADBOARD_MEANS)[0], "headLength">;
