import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../IHumanSkeletonLaw";
import { shareHumanHeadMean } from "../head-anatomy/shareHumanHeadMean";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { shareHumanHeadboard } from "../head-prior/shareHumanHeadboard";
import type { IHumanHeadMidline } from "./IHumanHeadMidline";
import { humanHeadMidlineOf } from "./humanHeadMidlineOf";
import { humanHeadNasionDepth } from "./humanHeadNasionDepth";
import { humanNasalBridgeLength } from "./humanNasalBridgeLength";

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
 * @param joints The head's tragion in the calibration frame, mm.
 * @returns The landmarks, mm.
 */
export function humanHeadLandmarksOf(
  measures: Pick<IAutoMovieHumanBodyMeasures, "sex" | "stature">,
  head: IAutoMovieHumanHeadIdentity,
  joints: Pick<IHumanSkeletonLaw.IHead, "tragion">,
): IHumanHeadLandmarks {
  const own: 0 | 1 = measures.sex === "female" ? 0 : 1;
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[own];

  const vertex: number = measures.stature;
  const { gx, rx, snx, pgx, noseRise, menton, turn, pg, sto, sn, root, n, g, measured }: IHumanHeadMidline = humanHeadMidlineOf(
    measures,
    head,
  );
  if (g <= n || vertex <= g || pg < menton || sto <= pg || sn <= sto)
    throw new Error("The sagittal profile requires ordered facial stations");
  const face: number = head.faceHeight;
  const nose: number = head.face.nose.height;
  const protrusion: number = head.face.nose.protrusion;

  // The pronasale closes the nasal triangle ahead of the nose's height.
  const bridge: number = humanNasalBridgeLength(measures.sex, head);
  if (bridge <= Math.abs(nose - protrusion) || bridge >= nose + protrusion)
    throw new Error("The nasal bridge cannot form a nondegenerate nasal triangle");
  // Rounding may carry the cosine of a nearly flat triangle past one.
  const cosine: number = Math.max(
    -1,
    Math.min(
      1,
      (nose * nose + protrusion * protrusion - bridge * bridge) / (2 * nose * protrusion),
    ),
  );
  const sine: number = Math.sqrt((1 - cosine) * (1 + cosine));
  // Turn the subnasale-to-nasion chord towards the front, then scale it to the protrusion.
  const ratio: number = protrusion / nose;
  const prn: P2 = [
    snx + ratio * (noseRise * sine - snx * cosine),
    sn + ratio * (noseRise * cosine + snx * sine),
  ];

  // Signed distances ahead of the line from subnasale to pogonion.
  const span: number = AutoMovieGeometryMath.hypot(snx - pgx, sn - pg);
  const tangent: P2 = [(snx - pgx) / span, (sn - pg) / span];
  const upperLip: number = head.face.mouth.upperVermilionHeight;
  const lowerLip: number = head.face.mouth.lowerVermilionHeight;
  const upperOffset: number = head.upperLipProtrusion ??
    shareHumanHeadMean(measures.sex, "upperLipProtrusion", "faceHeight") * face;
  const lowerOffset: number = head.lowerLipProtrusion ??
    shareHumanHeadMean(measures.sex, "lowerLipProtrusion", "faceHeight") * face;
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
    const along: number = sign *
      Math.sqrt((height - normal) * (height + normal));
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
  if (tragionY >= vertex || tragionY <= menton)
    throw new Error("Tragion measurements do not fit the head frame");
  const depth: number = humanHeadNasionDepth(measures.sex, head, n - tragionY);
  const nx: number = tragionX + depth;
  function placed(point: P2): P2 {
    return [nx + point[0], point[1]];
  }

  const mentonPoint: P2 = placed([pgx - turn, menton]);
  /** A place beside the forehead, ahead between tragion and glabella and up between sellion and glabella. */
  function beside(place: "frontotemporale" | "zygofrontale"): P2 {
    return [
      tragionX + shareHumanHeadboard(mean, place, "tragion", "glabella", 0) * (depth + gx),
      root + shareHumanHeadboard(mean, place, "sellion", "glabella", 1) * (g - root),
    ];
  }
  return {
    glabella: placed([gx, g]),
    frontotemporale: beside("frontotemporale"),
    zygofrontale: beside("zygofrontale"),
    nasion: [nx, n],
    sellion: placed([rx, root]),
    pronasale: placed(prn),
    subnasale: placed([snx, sn]),
    stomion: placed(stomion),
    labraleSuperius: placed(ls),
    labraleInferius: placed(li),
    pogonion: placed([pgx, pg]),
    menton: mentonPoint,
    tragion: [tragionX, tragionY],
    zygion: [
      tragionX + shareHumanHeadboard(mean, "zygion", "tragion", "sellion", 0) * (depth + rx),
      tragionY - shareHumanHeadboard(mean, "zygion", "tragion", "menton", 1) * (tragionY - menton),
    ],
    gonion: [
      tragionX + shareHumanHeadboard(mean, "gonion", "tragion", "menton", 0) * (mentonPoint[0] - tragionX),
      tragionY - shareHumanHeadboard(mean, "gonion", "tragion", "menton", 1) * (tragionY - menton),
    ],
  };
}

/** A landmark's forward place and height. */
type P2 = [number, number];
