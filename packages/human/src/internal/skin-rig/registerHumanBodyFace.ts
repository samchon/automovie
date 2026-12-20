import { AutoMovieGeometryMath, AutoMovieGeometryViewOutlineRead } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { humanHeadLipContactCreate } from "../head/head-lip-contact/humanHeadLipContactCreate";
import { humanHeadMassPartHalfWidth } from "../head/head-mass-part/humanHeadMassPartHalfWidth";
import { humanMouthCreate } from "../head/mouth/humanMouthCreate";

/**
 * Register the generated face and the oral anatomy behind its closed lips.
 * All mass reads lie below nasion, where the lower original is invariant
 * under the cranial tape solve. No regional loft, aperture or mesh is needed.
 */
export function registerHumanBodyFace(
  body: IAutoMovieHumanBodyPreparation.IOutput,
): {
  faceLandmarks: IAutoMovieHumanFaceLandmarks;
  mouth: IAutoMovieHumanOralAnatomy;
} {
  const { source, eyes, landmarks } = body.head;
  const { plan, part } = source.tapeInvariant;
  const marks = plan.landmarks;
  const outline = source.guideCurves.curves[0]!.outline;
  if (outline === null) throw new Error("Missing head front guide");
  const jaw = body.anatomy.bones.find((bone) => bone.bone === "jaw");
  if (jaw === undefined) throw new Error("Missing jaw centre");
  const medial = landmarks.endocanthion;
  if (medial === undefined) throw new Error("Missing medial eye margins");
  function eye(
    side: "left" | "right",
  ): NonNullable<IAutoMovieHumanFaceLandmarks["leftEye"]> {
    const seat = eyes.find((item) => item.side === side);
    if (seat === undefined) throw new Error(`Missing ${side} globe`);
    return {
      globe: reflect(seat.centre),
      endocanthion: reflect(medial![side]),
      exocanthion: reflect(landmarks.exocanthion[side]),
    };
  }
  // A vermilion height is the full chord. The dental model needs its
  // vertical projection and the anterior position at that same border.
  const contact = humanHeadLipContactCreate(part, plan.stomion);
  const upper = contact.section(0, plan.upperLip, 1, null);
  const lower = contact.section(0, plan.lowerLip, -1, null);
  const centre = upper.resting;
  const corner = contact.at(-plan.mouthWidth).point;
  function front(y: number): number {
    const x = AutoMovieGeometryViewOutlineRead.value(outline!, y);
    if (!x.success) throw new Error(`No facial profile at ${y} mm`);
    return part.axis.at(y).origin[0] + x.value;
  }
  // A receding chin need not have an absolute backward extremum. Estimate
  // each crease at its largest posterior departure from the chord joining
  // its anatomical endpoints, even when the head is tilted in profile.
  function crease(lo: number, hi: number): [number, number] {
    const start = front(lo);
    const slope = (front(hi) - start) / (hi - lo);
    const { at, value } = AutoMovieGeometryMath.bracketedMinimum(
      (y: number): number => front(y) - (start + slope * (y - lo)),
      lo,
      hi,
      Math.sqrt(Number.EPSILON) * (hi - lo),
    );
    if (!(value <
      0))
      throw new Error(`No recessed facial profile between ${lo} and ${hi} mm`);
    return [start + slope * (at - lo) + value, at];
  }
  const cervical = crease(plan.neck.level, plan.menton);
  const sublabiale = crease(marks.pogonion[1], lower.border[1]);
  const { mouth } = humanMouthCreate({
    stomion: centre[1],
    width: plan.mouthWidth,
    upper: upper.border[1] - centre[1],
    lower: centre[1] - lower.border[1],
    gap: 0,
    subnasale: plan.subnasale,
    menton: [...marks.menton],
    cervical,
    sex: plan.sex,
    gonion: marks.gonion[0],
    jaw: [jaw.position[0], jaw.position[1]],
    // The two authored lip sources share a horizontal contact locus.
    contact: () => centre[1],
    front: (y: number, z: number): number => {
      if (z !== 0) throw new Error("Oral registration requested an aperture");
      return y === centre[1] ? centre[0] : y === upper.border[1] ? upper.border[0] : front(y);
    },
  }, { aperture: false });
  return {
    mouth,
    faceLandmarks: {
      ...eye("right"),
      leftEye: eye("left"),
      nasion: [...marks.nasion, 0],
      pronasale: [...marks.pronasale, 0],
      subnasale: [...marks.subnasale, 0],
      stomion: centre,
      labraleInferius: lower.border,
      sublabiale: [...sublabiale, 0],
      pogonion: [...marks.pogonion, 0],
      menton: [...marks.menton, 0],
      cheilion: reflect(corner),
      tragion: [
        ...marks.tragion,
        humanHeadMassPartHalfWidth(plan, marks.tragion[1]),
      ],
    },
  };
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [x, y, -z];
}
