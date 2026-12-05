import { AutoMovieEngineViewSection, AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieHumanHeadDome, IAutoMovieHumanHeadFeatures, IAutoMovieHumanHeadLandmarks, IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadPrior, IAutoMovieViewPart } from "@automovie/interface";
import { HUMAN_HEAD_INNER_PARTS_INSET } from "./HUMAN_HEAD_INNER_PARTS_INSET";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanHeadDomeAttempt } from "../head-dome/humanHeadDomeAttempt";
import { humanHeadLipPartMidline } from "../head-lip-part/humanHeadLipPartMidline";


/**
 * Every inner part of a person.
 *
 * @param plan The landmark skeleton.
 * @param parents The identical evaluated original parents, before any Boolean
 *   realization.
 * @returns The parts, each naming its parent.
 * @evidence contracts/common.md#principled-implementation Preserves Euclidean source landmarks, al-al apices and the retained alar vertical n-prn ratios; dividing by the nasal unit direction's Y component converts height to local long support.
 * @evidence contracts/common.md#clear-and-simple-design Shares one nasal frame and returns the explicit inner-part list for Composer, leaving joins to the tree.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not fit a reference or shift a part after placement. The retained ratios, floors, embedding allowance and cutter axes are conventions rather than anatomical measurements.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes alar ratio units, cap placement and the still-unrealized openings and lining.
 * @evidence contracts/performance.md#efficient-algorithms Seven requests combine fixed vector/cap work with original scalar admission, O(n log n) source-site ordering, bounded native contact/plane inverses and one prepared native curvature read per success.
 * @evidence contracts/performance.md#reuse-equivalent-work Reuses nasal directions and the original lip sites within this assembly; each view is produced once and borrowed by Composer.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns caller-owned views and metadata, with call-local vectors and no cache, task or handle ownership.
 */
export function humanHeadInnerPartsOf(
  plan: IAutoMovieHumanHeadLayout,
  parents: ReadonlyMap<string, IAutoMovieViewPart>,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  function parent(name: string): IAutoMovieViewPart {
    const source: IAutoMovieViewPart | undefined = parents.get(name);
    if (source === undefined)
      throw new Error(`Inner part has no actual original parent ${name}`);
    return source;
  }
  const mass: IAutoMovieViewPart = parent("head.mass");
  const nose: IAutoMovieViewPart = parent("nose");
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const k: number = plan.scale;
  const f: IAutoMovieHumanHeadPrior.IFace =
    HUMAN_HEAD_PRIOR_PRIOR.face;
  const out: IAutoMovieHumanHeadFeatures.IFeature[] = [];
  const alarSpan: number = plan.nasion - plan.tip;
  const nasalForward: number = m.pronasale[0] - m.subnasale[0];

  // The nose's frame: up along the dorsum's chord, forward square to it.
  const up: [number, number, number] = unit([
    m.nasion[0] - m.subnasale[0],
    m.nasion[1] - m.subnasale[1],
    0,
  ]);
  const forward: [number, number, number] = [up[1], -up[0], 0];
  const tip: [number, number, number] = [m.pronasale[0], m.pronasale[1], 0];
  out.push(
    ...part(
      "nose.lobule",
      "nose",
      "merge",
      sub(tip, scale(forward, HUMAN_HEAD_INNER_PARTS_INSET + (f.tipBall[2]! * plan.noseWidth) / 2)),
      forward,
      up,
      [
        f.tipBall[2]! * plan.noseWidth,
        f.tipBall[2]! * plan.noseWidth,
        f.tipBall[2]! * plan.noseWidth,
        f.tipBall[2]! * plan.noseWidth,
      ],
      HUMAN_HEAD_INNER_PARTS_INSET + (f.tipBall[2]! * plan.noseWidth) / 2,
      tip,
      nose,
      attempts,
    ),
  );
  for (const sign of [1, -1] as const) {
    const side: string = sign > 0 ? "left" : "right";
    const half: number = f.ala[5]! * plan.noseWidth;

    // The lateral apex is alare. Both sides share x/y, so these two
    // apices are exactly the supplied Euclidean al-al width apart.
    const centre: [number, number, number] = [
      m.subnasale[0] + f.nostrilCentre[0]! * nasalForward,
      m.subnasale[1] + f.ala[2]! * alarSpan,
      sign * (plan.noseWidth - half),
    ];

    // Prior.ala's half-heights are vertical n-prn ratios. A tilted local
    // support contributes only up.y of its length to that vertical span.
    const ala: IAutoMovieHumanHeadFeatures.IFeature[] = part(
      `nose.ala.${side}`,
      "nose",
      "merge",
      sub(centre, [0, 0, sign * HUMAN_HEAD_INNER_PARTS_INSET]),
      [0, 0, sign],
      up,
      [
        (f.ala[3]! * alarSpan) / up[1],
        half,
        (f.ala[4]! * alarSpan) / up[1],
        half,
      ],
      HUMAN_HEAD_INNER_PARTS_INSET + half,
      centre,
      nose,
      attempts,
    );
    out.push(...ala);
    const nostril: [number, number, number] = [
      m.subnasale[0] + f.nostrilCentre[0]! * nasalForward,
      m.subnasale[1],
      sign * f.nostrilCentre[1]! * plan.noseWidth,
    ];

    // The nostril opens in the alar base, halfway between the midline and
    // alare, where the nasal body (dorsum and columella, `face.dorsum`
    // half widths) has already narrowed inside it. Its upward axis
    // therefore enters material through this side's alar lobule, never
    // through the nasal body's wall, so that ala's original is its material
    // contact. The cumulative nose subtree, which merges this ala before
    // the nostril, remains its tree parent.
    out.push(
      ...part(
        `nose.nostril.${side}`,
        "nose",
        "diff",
        [nostril[0], nostril[1] - HUMAN_HEAD_INNER_PARTS_INSET, nostril[2]],
        [0, 1, 0],
        [1, 0, 0],
        [
          f.nostrilSize[0]! * plan.noseWidth,
          f.nostrilSize[1]! * plan.noseWidth,
          f.nostrilSize[0]! * plan.noseWidth,
          f.nostrilSize[1]! * plan.noseWidth,
        ],
        HUMAN_HEAD_INNER_PARTS_INSET + 8.8 * k,
        nostril,
        ala[0]?.part ?? `nose.ala.${side}`,
        attempts,
      ),
    );
  }

  // The philtral groove and the mentolabial sulcus, cut from the head mass.
  const ls: [number, number, number] = humanHeadLipPartMidline(
    plan,
    true,
  );
  const philtral: [number, number, number] = unit([
    m.subnasale[0] - ls[0],
    m.subnasale[1] - ls[1],
    0,
  ]);
  const philtralInward: [number, number, number] = [
    -philtral[1],
    philtral[0],
    0,
  ];
  const philtralCentre: [number, number, number] = [
    (m.subnasale[0] + ls[0]) / 2,
    (m.subnasale[1] + ls[1]) / 2,
    0,
  ];
  const philtralHalf: number =
    Math.hypot(m.subnasale[0] - ls[0], m.subnasale[1] - ls[1]) / 2;
  out.push(
    ...part(
      "philtrum",
      "head.mass",
      "diff",
      sub(philtralCentre, scale(philtralInward, HUMAN_HEAD_INNER_PARTS_INSET)),
      philtralInward,
      philtral,
      [philtralHalf, f.philtrum[1]! * k, philtralHalf, f.philtrum[1]! * k],
      HUMAN_HEAD_INNER_PARTS_INSET + f.philtrum[0]! * k,
      philtralCentre,
      mass,
      attempts,
    ),
  );
  const li: [number, number, number] = humanHeadLipPartMidline(
    plan,
    false,
  );
  const lowerChord: [number, number, number] = unit([
    li[0] - m.pogonion[0],
    li[1] - m.pogonion[1],
    0,
  ]);
  const sulcusInward: [number, number, number] = [
    -lowerChord[1],
    lowerChord[0],
    0,
  ];
  const sulcusCentre: [number, number, number] = [
    (li[0] + m.pogonion[0]) / 2,
    (li[1] + m.pogonion[1]) / 2,
    0,
  ];
  const sulcus: number =
    HUMAN_HEAD_PRIOR_PRIOR.profile.sulcus *
    (plan.faceHeight / HUMAN_HEAD_PRIOR_PRIOR.profile.unit);
  out.push(
    ...part(
      "sulcus.mentolabial",
      "head.mass",
      "diff",
      sub(sulcusCentre, scale(sulcusInward, HUMAN_HEAD_INNER_PARTS_INSET)),
      sulcusInward,
      [0, 0, 1],
      [plan.mouthWidth, sulcus, plan.mouthWidth, sulcus],
      HUMAN_HEAD_INNER_PARTS_INSET + sulcus,
      sulcusCentre,
      mass,
      attempts,
    ),
  );

  return out;
}

/**
 * One inner part.
 * Parameter host: The original material parent, or the name of a required one
 * whose own source failed; that name records this part as a failed attempt
 * instead of authoring it without its contact.
 */
function part(
  name: string,
  parent: string,
  join: "merge" | "diff",
  origin: [number, number, number],
  outward: [number, number, number],
  along: [number, number, number],
  extents: [number, number, number, number],
  height: number,
  seed: [number, number, number],
  host: IAutoMovieViewPart | string,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  const h: number = Math.max(HUMAN_HEAD_INNER_PARTS_INSET + 0.5, height);
  const e: [number, number, number, number] = extents.map(
    (x: number): number => Math.max(0.5, Math.abs(x)),
  ) as [number, number, number, number];
  const dome: Omit<IAutoMovieHumanHeadDome.IDome, "host"> = {
    name,
    origin,
    outward,
    along,
    extents: e,
    height: h,
    profile: 2,
    shoulder: AutoMovieEngineViewSection.ELLIPSE,
  };

  // A missing material parent is its own failed premise, recorded like
  // any other attempt, so the composer still refuses the whole head.
  if (typeof host === "string") {
    const error: string = `Dome ${name} has no original material parent ${host}`;
    if (attempts === undefined) throw new Error(error);
    attempts.push({
      name,
      definition: dome,
      parent: host,
      parentSource: null,
      domain: null,
      base: [...origin],
      point: [...seed],
      attachment: null,
      error,
    });
    return [];
  }
  const source: IAutoMovieHumanHeadDome.IPart | null =
    humanHeadDomeAttempt(dome, host, seed, attempts);
  return source === null
    ? []
    : [
        {
          part: source,
          join,
          seed,
          contact:
            source.attachment === null || source.attachment.parameter === null
              ? HUMAN_HEAD_INNER_PARTS_INSET
              : source.stations.at(-1)! - h + source.attachment.parameter,
          size: {
            height: h - HUMAN_HEAD_INNER_PARTS_INSET,
            halfExtent: Math.min(...e),
          },
          parent,
          ...(host === undefined ? {} : { material: host }),
          ...(source.attachment === null
            ? {}
            : { attachment: source.attachment }),
          elongated: Math.max(...e) > 2 * Math.min(...e),
        },
      ];
}

/**
 * A vector scaled to length 1.
 */
function unit(a: [number, number, number]): [number, number, number] {
  // A zero vector stays zero.
  return AutoMovieEngineSolidVector.unit(a) ?? [0, 0, 0];
}

/**
 * Difference.
 */
function sub(
  a: readonly number[],
  b: readonly number[],
): [number, number, number] {
  return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
}

/**
 * Scaled vector.
 */
function scale(a: readonly number[], s: number): [number, number, number] {
  return [a[0]! * s, a[1]! * s, a[2]! * s];
}
