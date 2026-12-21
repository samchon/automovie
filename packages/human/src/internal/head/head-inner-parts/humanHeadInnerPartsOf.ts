import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLandmarks,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadDomeAttempt } from "../head-dome/humanHeadDomeAttempt";
import { humanHeadLipPartMidline } from "../head-lip-part/humanHeadLipPartMidline";
import { humanHeadLipPartOf } from "../head-lip-part/humanHeadLipPartOf";
import { humanHeadMassPartFrontAt } from "../head-mass-part/humanHeadMassPartFrontAt";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { HUMAN_HEAD_INNER_PARTS_INSET } from "./HUMAN_HEAD_INNER_PARTS_INSET";

/**
 * Every inner part of a person.
 *
 * @param plan The landmark skeleton.
 * @param parents The identical evaluated original parents, before any Boolean
 *   realization.
 * @returns The parts, each naming its parent.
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
  const radius: number = (f.tipBall[2]! * plan.noseWidth) / 2;
  out.push(
    ...part(
      "nose.lobule",
      "nose",
      "merge",
      sub(tip, scale(forward, HUMAN_HEAD_INNER_PARTS_INSET + radius)),
      forward,
      up,
      [radius, radius, radius, radius],
      HUMAN_HEAD_INNER_PARTS_INSET + radius,
      tip,
      nose,
      attempts,
    ),
  );
  const alarLevel: number = m.subnasale[1] + f.ala[2]! * alarSpan;
  const medial: [number, number, number] = nose.axis.at(alarLevel).origin;
  const sweep: number = (f.nostrilSweep * Math.PI) / 180;
  const anterior: number = Math.cos(sweep);
  const inward: number = Math.sin(sweep);
  for (const sign of [1, -1] as const) {
    const side: string = sign > 0 ? "left" : "right";
    const half: number = f.ala[5]! * plan.noseWidth;

    // The lateral apex is alare. Both sides share x/y, so these two
    // apices are exactly the supplied Euclidean al-al width apart.
    const centre: [number, number, number] = [
      m.subnasale[0] + f.nostrilCentre[0]! * nasalForward,
      alarLevel,
      sign * (plan.noseWidth - half),
    ];

    // Prior.ala's half-heights are vertical n-prn ratios. A tilted local
    // support contributes only up.y of its length to that vertical span.
    const ala: IAutoMovieHumanHeadFeatures.IFeature[] = part(
      `nose.ala.${side}`,
      "nose",
      "merge",
      // The narrow dorsal wall can lie medial to the alar centre by
      // more than one inset. Start the transverse axis at the septum
      // and keep its apex exactly at the supplied alare.
      [centre[0], centre[1], 0],
      [0, 0, sign],
      up,
      [
        (f.ala[3]! * alarSpan) / up[1],
        half,
        (f.ala[4]! * alarSpan) / up[1],
        half,
      ],
      plan.noseWidth,
      centre,
      nose,
      attempts,
      medial,
    );
    out.push(...ala);
    // Locate the aperture along the exposed wing. Its medial limit is the
    // original dorsal wall at this level, not the sagittal midline.
    const contact: number = ala[0]?.contact ?? 0;
    const lateral: number = contact +
      f.nostrilCentre[1]! * (plan.noseWidth -
      contact);
    const nostril: [number, number, number] = [
      medial[0] + (centre[0] - medial[0]) * lateral / plan.noseWidth,
      m.subnasale[1],
      sign * lateral,
    ];

    // The long axis runs anteromedially towards the columella, mirrored
    // across the sagittal plane. Cut through the assembled nose so the
    // dorsal wall cannot occlude the opening.
    out.push(
      ...part(
        `nose.nostril.${side}`,
        "nose",
        "diff",
        [nostril[0], nostril[1] - HUMAN_HEAD_INNER_PARTS_INSET, nostril[2]],
        [0, 1, 0],
        [anterior, 0, -sign * inward],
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
  const ls: [number, number, number] = humanHeadLipPartMidline(plan, true);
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
  // The landmark chord fixes height and direction. Its midpoint can lie
  // inside the curved face, so measure groove depth from the actual skin.
  const middle: number = (m.subnasale[1] + ls[1]) / 2;
  const philtralCentre: [number, number, number] = [
    humanHeadMassPartFrontAt(mass, middle, 0),
    middle,
    0,
  ];
  // Reserve the common transition at both ends of the cut.
  const philtralHalf: number = Math.max(0,
    Math.hypot(m.subnasale[0] - ls[0], m.subnasale[1] - ls[1]) / 2 -
    HUMAN_HEAD_INNER_PARTS_INSET,
  );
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
  const li: [number, number, number] = humanHeadLipPartMidline(plan, false);
  // The lower lip projects along the section normal at the midpoint
  // of its vermilion chord. Its border still limits the available skin.
  const lip: IAutoMovieViewPart = parents.get("lip.lower") ??
    humanHeadLipPartOf(plan, false, mass);
  const frame: IAutoMovieLoftSectionFrame = lip.axis.at(0);
  const lowerChord: [number, number, number] = unit([
    frame.origin[0] + frame.v[0] * plan.lips.lower - m.pogonion[0],
    frame.origin[1] + frame.v[1] * plan.lips.lower - m.pogonion[1],
    0,
  ]);
  const sulcusInward: [number, number, number] = [
    -lowerChord[1],
    lowerChord[0],
    0,
  ];
  const sulcusLevel: number = (li[1] + m.pogonion[1]) / 2;
  // The lower vermilion and the chin bound the material span. Use the
  // geometric mean of the prior depth and available span for the roll,
  // leaving skin on both sides for the adjacent seams.
  const chinHalf: number = Math.hypot(li[0] - m.pogonion[0], li[1] - m.pogonion[1]) / 2;
  const sulcusCentre: [number, number, number] = [
    humanHeadMassPartFrontAt(mass, sulcusLevel, 0),
    sulcusLevel,
    0,
  ];
  // Project the existing skin recess onto the same normal as the cut.
  const recess: number =
    (sulcusCentre[0] - m.pogonion[0]) * sulcusInward[0] +
    (sulcusCentre[1] - m.pogonion[1]) * sulcusInward[1];
  const sulcus: number = Math.max(0,
    HUMAN_HEAD_PRIOR_PRIOR.profile.sulcus *
    (plan.faceHeight / HUMAN_HEAD_PRIOR_PRIOR.profile.unit) - recess,
  );
  // If the original wall already supplies the recess, the residual
  // cutter only rounds the centre of the fold. Limit its lateral
  // reach to the available chin span. A full mouth-width cap at the
  // minimum depth runs out through the cheek before returning.
  const roll: number = sulcus === 0
    ? HUMAN_HEAD_INNER_PARTS_INSET / 2
    : Math.sqrt(sulcus * chinHalf);
  const reach = sulcus === 0 ? Math.min(chinHalf, plan.mouthWidth) : plan.mouthWidth;
  out.push(
    ...part(
      "sulcus.mentolabial",
      "head.mass",
      "diff",
      sub(sulcusCentre, scale(sulcusInward, HUMAN_HEAD_INNER_PARTS_INSET)),
      sulcusInward,
      [0, 0, 1],
      [reach, roll, reach, roll],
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
  alarRoot?: [number, number, number],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  const h: number = Math.max(HUMAN_HEAD_INNER_PARTS_INSET + 0.5, height);
  const e: [number, number, number, number] = extents.map((x: number): number =>
    Math.max(0.5, Math.abs(x)),
  ) as [number, number, number, number];
  const dome: Omit<IAutoMovieHumanHeadDome.IDome, "host"> = {
    name,
    origin,
    outward,
    along,
    extents: e,
    height: h,
    profile: 2,
    shoulder: AutoMovieGeometryViewSection.ELLIPSE,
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
  const depth: number = h - HUMAN_HEAD_INNER_PARTS_INSET;
  const source: IAutoMovieHumanHeadDome.IPart | null =
    humanHeadDomeAttempt(
      dome, host, seed, attempts, alarRoot,
      name === "philtrum" || name === "sulcus.mentolabial" ? depth : undefined,
    );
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
            height: depth,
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
  return AutoMovieGeometrySolidVector.unit(a) ?? [0, 0, 0];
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
