import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_HEAD_ANATOMY_FACE } from "../head/head-anatomy/HUMAN_HEAD_ANATOMY_FACE";
import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { HUMAN_CONDYLE_LAW } from "./HUMAN_CONDYLE_LAW";
import { HUMAN_JAW_LAW } from "./HUMAN_JAW_LAW";
import type { IHumanJawLaw } from "./IHumanJawLaw";
import type { IHumanJawRig } from "./IHumanJawRig";
import { guideHumanJaw } from "./guideHumanJaw";
import { humanJawAngles } from "./humanJawAngles";

/**
 * Approximate an unregistered jaw from a jaw law. A registered skin instead
 * uses deriveRegisteredHumanJaw and its own incisal observations.
 *
 * The law's head reaches this one by the similarity in the midsagittal plane
 * that carries its eyes' midpoint and lower incisors' edge onto this head's,
 * landmarks both heads have. It places the pivot, turns each channel's axis and
 * scales each slide.
 *
 * One hinge under the head carries the mandible. An opening turns about one
 * centre below the condyle, where Mehl et al. 2025 place it: 32 mm below and
 * level with the condyle at full opening. A side shift turns about the near
 * condyle while the far one glides along its path (`guideHumanJaw`). Side shifts,
 * protrusion and opening add up: the jaw is shifted as from its closed place and
 * the opened jaw rides on it. Each channel's turn is split into the
 * jaw's clinical angles in the engine's order (twist, then abduction, then
 * flexion, nearest the bone). `residual` is the slide a turn about the joint
 * leaves of the channel's motion, so `jawOpen` leaves none unless a pivot was
 * observed elsewhere.
 *
 * ESTIMATE: the flexion limit opens the lower incisors' edge by the mean mouth
 * opening of both sexes along its chord. This is not a measured distance
 * between the two dental arches.
 *
 * References: MakeHuman community, MPFB2 d9648f3,
 * `src/mpfb/data/rigs/standard/rig.default.json` (CC0), the `jaw` bone;
 * A. C. Mehl et al., Clin. Oral Investig. 29:530, 2025,
 * doi:10.1007/s00784-025-06619-4.
 *
 * @param eye The eye midpoint in sagittal projection, millimetres.
 * @param mouth The mouth, millimetres.
 * @param law The jaw's landmarks and channels.
 * @param observedPivot This person's own hinge, metres.
 * @param notes Takes each motion that ends short of what it asks for.
 * @returns The jaw's joint and channels, metres and degrees.
 */
export function deriveHumanJawRig(
  eye: readonly number[],
  mouth: Pick<IAutoMovieHumanOralAnatomy, "teeth">,
  law: IHumanJawLaw = HUMAN_JAW_LAW,
  observedPivot?: AutoMovieVector3Tuple,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanJawRig {
  const centrals: IAutoMovieHumanToothPlacement[] = mouth.teeth
    .filter((t: IAutoMovieHumanToothPlacement): boolean => t.jaw === "lower")
    .sort(
      (
        a: IAutoMovieHumanToothPlacement,
        b: IAutoMovieHumanToothPlacement,
      ): number =>
        Math.abs(a.neck[2]) - Math.abs(b.neck[2]),
    )
    .slice(0, 2);
  if (centrals.length !== 2)
    throw new Error("A jaw needs the lower central incisors.");
  function edge(t: IAutoMovieHumanToothPlacement, k: number): number {
    return t.neck[k]! + t.axis[k]! * t.crown.height;
  }
  const incisor: AutoMovieVector3Tuple = [
    (edge(centrals[0]!, 0) + edge(centrals[1]!, 0)) / 2,
    (edge(centrals[0]!, 1) + edge(centrals[1]!, 1)) / 2,
    0,
  ];

  // The similarity k = u / U of complex numbers, where U and u run from the
  // eyes' midpoint to the incisors' edge in the law's head and this one.
  const ux: number = incisor[0] - eye[0]!;
  const uy: number = incisor[1] - eye[1]!;
  const [Ux, Uy] = law.incisor;
  const norm: number = Ux * Ux + Uy * Uy;
  const ka: number = (ux * Ux + uy * Uy) / norm;
  const kb: number = (uy * Ux - ux * Uy) / norm;
  const scale: number = Math.hypot(ka, kb);
  function carry(v: readonly number[]): AutoMovieVector3Tuple {
    return [
      ka * v[0]! - kb * v[1]!,
      kb * v[0]! + ka * v[1]!,
      scale * (v[2] ?? 0),
    ];
  }
  function turn(axis: readonly number[]): AutoMovieVector3Tuple {
    const n: number = Math.hypot(axis[0]!, axis[1]!, axis[2]!);
    const scaled: number = scale * n;
    return [
      (ka * axis[0]! - kb * axis[1]!) / scaled,
      (kb * axis[0]! + ka * axis[1]!) / scaled,
      axis[2]! / n,
    ];
  }
  const centre: AutoMovieVector3Tuple = carry(law.pivot);
  centre[0] += eye[0]!;
  centre[1] += eye[1]!;
  const pivot: AutoMovieVector3Tuple = observedPivot
    ? [
        observedPivot[0] * 1000,
        observedPivot[1] * 1000,
        observedPivot[2] * 1000,
      ]
    : centre;
  const lever: AutoMovieVector3Tuple = [
    incisor[0] - pivot[0],
    incisor[1] - pivot[1],
    incisor[2] - pivot[2],
  ];
  const reach: number = Math.hypot(lever[0], lever[1]);
  // The chord of a quarter turn is the widest that a mouth is drawn with.
  const opening: number = Math.min(OPENING, Math.SQRT2 * reach);
  if (opening < OPENING) notes.push({
    node: "jaw", contract: "the opening of the mouth",
    detail: `The incisors stand ${reach.toFixed(2)} mm from the joint of the jaw, too near to open by ${OPENING.toFixed(2)} mm. The jaw opens by ${opening.toFixed(2)} mm.`,
  });

  const offset: AutoMovieVector3Tuple = [
    pivot[0] - centre[0],
    pivot[1] - centre[1],
    pivot[2] - centre[2],
  ];
  const guided: IHumanJawLaw = guideHumanJaw(law, HUMAN_CONDYLE_LAW, notes);
  const channels: IHumanJawRig.IChannel[] = guided.channels.map(
    (row: IHumanJawLaw["channels"][number]): IHumanJawRig.IChannel => {
      const rotation: AutoMovieQuaternionTuple =
        humanSkeletonMathFromAxisAngle(turn(row.axis), row.degrees);
      // r = (R - I)(pivot - centre) + slide: what turning about the joint
      // misses of turning about the law's centre and sliding.
      const turned: AutoMovieVector3Tuple = humanSkeletonMathRotate(
        rotation,
        offset,
      );
      const slide: AutoMovieVector3Tuple = carry(row.slide);
      const residual: AutoMovieVector3Tuple = [
        turned[0] - offset[0] + slide[0],
        turned[1] - offset[1] + slide[1],
        turned[2] - offset[2] + slide[2],
      ];
      const arm: AutoMovieVector3Tuple = humanSkeletonMathRotate(rotation, lever);
      const [flexion, abduction, twist]: ReturnType<typeof humanJawAngles> =
        humanJawAngles(rotation);
      return {
        channel: row.channel,
        flexion,
        abduction,
        twist,
        rotation,
        residual: [
          residual[0] / 1000,
          residual[1] / 1000,
          residual[2] / 1000,
        ],
        incisorShift: [
          (arm[0] + pivot[0] + residual[0] - incisor[0]) / 1000,
          (arm[1] + pivot[1] + residual[1] - incisor[1]) / 1000,
          (arm[2] + pivot[2] + residual[2] - incisor[2]) / 1000,
        ],
      };
    },
  );
  return {
    pivot: observedPivot ?? [pivot[0] / 1000, pivot[1] / 1000, 0],
    incisor: [incisor[0] / 1000, incisor[1] / 1000, 0],
    headTurn: Math.atan2(kb, ka) * DEGREES,
    reach: reach / 1000,
    flexionLimit: 2 * Math.asin(opening / (2 * reach)) * DEGREES,
    channels,
  };
}

/** Chord of a full opening, mm, the mean of both sexes. */
const OPENING: number =
  (HUMAN_HEAD_ANATOMY_FACE.mouthOpening.mean[0] +
    HUMAN_HEAD_ANATOMY_FACE.mouthOpening.mean[1]) / 2;

const DEGREES: number = 180 / Math.PI;
