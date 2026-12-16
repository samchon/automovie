import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitLine,
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandDigitBones,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanHandVectorAcross } from "../../hand/hand-vector/humanHandVectorAcross";
import { HUMAN_HAND_WEB_CREST_PALMAR_SHARE } from "../../hand/hand-web-crest/HUMAN_HAND_WEB_CREST_PALMAR_SHARE";
import type { IHumanNailPlateParams } from "../../limbs/nails/IHumanNailPlateParams";
import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";
import { humanDigitLineBuild } from "../digit-line/humanDigitLineBuild";
import { humanDigitPalmarSharePrepareShare } from "../digit-palmar-share/humanDigitPalmarSharePrepareShare";
import { humanDigitProfileNail } from "../digit-profile/humanDigitProfileNail";
import { humanDigitProfileOf } from "../digit-profile/humanDigitProfileOf";
import { humanDigitProfilePlateOf } from "../digit-profile/humanDigitProfilePlateOf";
import { humanDigitProfileSpan } from "../digit-profile/humanDigitProfileSpan";
import { humanDigitProfileWindows } from "../digit-profile/humanDigitProfileWindows";
import { humanDigitRingControls } from "../digit-ring/humanDigitRingControls";
import { humanDigitSectionKnots } from "../digit-section/humanDigitSectionKnots";
import { humanDigitTipCapApex } from "../digit-tip-cap/humanDigitTipCapApex";
import { humanDigitTipCapStart } from "../digit-tip-cap/humanDigitTipCapStart";
import { humanHandDigitLawLinePoint } from "../hand-digit-law/humanHandDigitLawLinePoint";
import { sampleHumanDigitKnots } from "../sampleHumanDigitKnots";

/**
 * A digit's line, sections, tip and first section on its legs. A finger's
 * sections follow the phalanx span law from its own root section (the
 * form's, scaled by the hand's across and through scales), the thumb's are
 * the form's read at the same share of the way from the root to the tip;
 * both carry the joint swellings, creases, pulp and nail of
 * `AutoMovieHumanDigitProfile`, each drawn as the four-guide ring
 * (`AutoMovieHumanDigitRing`); the line turns at each joint over the
 * elbow's rule, half a length of `softness` times the joint's radius; the
 * tip closes where its radius equals the length left to the apex
 * (`AutoMovieHumanDigitTipCap`).
 *
 * @param rootAt Length along the line of the digit's root, where the form's sections start; 0 for the thumb, whose line starts at its root.
 * @param joints Lengths of its joints along the line, proximal first.
 */
export function humanHandDigitBonesOnBones(
  d: IAutoMovieHumanHandDigit,
  start: AutoMovieVector3Tuple,
  legs: IAutoMovieHumanHandDigitBones.OnBonesLegs,
  rootAt: number,
  joints: readonly number[],
  hand: IAutoMovieHumanHandScales,
  transverse?: AutoMovieVector3Tuple,
  nail?: IHumanNailPlateParams,
): IAutoMovieHumanHandFinger {
  const length: number = legs.reduce(
    (s: number, l: { length: number }): number => s + l.length,
    0,
  );
  const width: [number, number][] = d.width.map(
    (k: IAutoMovieHumanHandDigit["width"][number]): [number, number] => [
      k.length,
      k.halfWidth,
    ],
  );
  const depth: [number, number][] = d.depth.map(
    (k: IAutoMovieHumanHandDigit["depth"][number]): [number, number] => [
      k.length,
      k.halfDepth,
    ],
  );
  const formEnd: number =
    d.cap +
    AutoMovieCoreSolidVector.norm(
      AutoMovieCoreSolidVector.sub(
        d.pole,
        humanHandDigitLawLinePoint(d, d.cap),
      ),
    );
  const widthAt = humanMonotoneCubicPrepareInterpolate(width);
  const depthAt = humanMonotoneCubicPrepareInterpolate(depth);
  function size(s: number): [number, number] {
    const f: number = Math.min(
      d.cap,
      Math.min(1, Math.max(0, (s - rootAt) / (length - rootAt))) * formEnd,
    );
    return [widthAt(f) * hand.across, depthAt(f) * hand.through];
  }
  function radius(s: number): number {
    const [w, h] = size(s);
    return Math.sqrt(w * h);
  }
  const softness: number = HUMAN_ARM_PRIOR_PRIOR.arm.softness;
  const line: IAutoMovieHumanDigitLine.ILine = humanDigitLineBuild(
    start,
    legs.map(
      (
        l: { direction: AutoMovieVector3Tuple; length: number },
        i: number,
      ): IAutoMovieHumanDigitLine.ILeg => ({
        direction: l.direction,
        length: l.length,
        turn: i + 1 < legs.length ? softness * radius(joints[i]!) : 0,
      }),
    ),
    FINGER_STEP,
  );

  // The form's own section, its palmar half's share of the depth by phalanx:
  // the thumb's base, and the root every finger's span law scales to.
  function prepareFormBase(): (s: number) => [number, number, number] {
    const palmarShare: (s: number) => number =
      humanDigitPalmarSharePrepareShare(joints, length);

    return (s: number): [number, number, number] => {
      const [w, h] = size(s);
      const r: number = palmarShare(s);
      return [w, (2 * h * r) / (1 + r), (2 * h) / (1 + r)];
    };
  }

  // The form's cap, the end of the distal span: where its radius reaches
  // the length left to the apex.
  const formCap: number = humanDigitTipCapStart({
    radius,
    length,
    from: rootAt,
  });
  const thumb: boolean = rootAt === 0;
  const base: (s: number) => [number, number, number] = thumb && d.sectionKnots === undefined
    ? prepareFormBase()
    : humanDigitProfileSpan(size(rootAt), [
        rootAt,
        joints[0]!,
        joints[1]!,
        formCap,
      ], d.sectionKnots);
  const profile: IAutoMovieHumanDigitProfile.IInput = {
    base,
    root: rootAt,
    joints: [joints[0]!, joints[1]!],
    length,
    cap: formCap,
    softness,
    thumb,
    jointReliefShare: d.jointReliefShare,
    pulp: d.pulp,
  };
  const nailSize: IAutoMovieHumanNailPlate.ISize =
    humanDigitProfilePlateOf(profile, nail);
  const shape: (s: number) => IAutoMovieHumanDigitSection.IShape =
    humanDigitProfileOf(profile, nailSize);

  // The tip closes where the composed section's radius reaches the length
  // left to the apex (`AutoMovieHumanDigitTipCap`).
  const cap: number = humanDigitTipCapStart({
    radius: (s: number): number => {
      const q: IAutoMovieHumanDigitSection.IShape = shape(s);

      return Math.sqrt(q.width * ((q.palmar + q.dorsal) / 2));
    },
    length,
    from: rootAt,
  });
  const pole: AutoMovieVector3Tuple = humanDigitTipCapApex(
    line.at(cap),
    line.tangent(cap),
    cap,
    length,
  );
  const across: AutoMovieVector3Tuple = [
    ...(transverse ?? HUMAN_ARM_PRIOR_PRIOR.hand.across),
  ];
  const sense: number = d.angles.length > 1 && d.angles[1]! < 0 ? -1 : 1;
  function ring(s: number): AutoMovieVector3Tuple[] {
    const c: AutoMovieVector3Tuple = line.at(s);
    const t: AutoMovieVector3Tuple = line.tangent(Math.min(cap, s));
    const b: AutoMovieVector3Tuple = humanHandVectorAcross(across, t);
    const n: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(b, t);
    const count: number = d.angles.length;
    const knots: [number, number][] = sectionKnots(
      shape(Math.min(cap, s)),
      count,
    );
    return knots.map(
      (_: [number, number], m: number): AutoMovieVector3Tuple => {
        const [x, y] = knots[sense === 1 ? m : (count - m) % count]!;
        return [
          c[0] + x * b[0] + y * n[0],
          c[1] + x * b[1] + y * n[1],
          c[2] + x * b[2] + y * n[2],
        ];
      },
    );
  }

  // Its first own section from its own bones: where it parts from its
  // neighbours on the palm, the palmar web halfway along its proximal
  // phalanx (`AutoMovieHumanHandWebCrest.PALMAR_SHARE`, Gray 1918), past it
  // by the blend width of its own size; the web surface from the palm's ring
  // adapts to it. The proximal phalanx runs from the line's start (a
  // finger's MCP) or from the thumb's MCP (its first joint) to the next
  // joint.
  const p1From: number = thumb ? joints[0]! : 0;
  const p1To: number = thumb ? joints[1]! : joints[0]!;
  const web: number =
    p1From + HUMAN_HAND_WEB_CREST_PALMAR_SHARE * (p1To - p1From);
  const webShape: IAutoMovieHumanDigitSection.IShape = shape(web);
  const first: number = Math.min(
    cap - 3,
    Math.max(
      rootAt,
      web +
        humanSeamUnionWidth(
          (webShape.palmar + webShape.dorsal) / 2,
          webShape.width,
        ),
    ),
  );
  // The nail plate's window; its dorsal side is the section's -y
  // (`AutoMovieHumanDigitSection`), the ring's -n.
  const plate: IOnBonesPlate = humanDigitProfileNail(profile, nailSize);
  const plateTangent: AutoMovieVector3Tuple = line.tangent(plate.root);
  const plateNormal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    humanHandVectorAcross(across, plateTangent),
    plateTangent,
  );
  const plateLength: number = AutoMovieCoreSolidVector.norm(plateNormal);
  if (!(plateLength > 0 && Number.isFinite(plateLength)))
    throw new Error("Digit needs a transverse axis independent of its tangent");
  const dorsal: AutoMovieVector3Tuple = [
    -plateNormal[0] / plateLength,
    -plateNormal[1] / plateLength,
    -plateNormal[2] / plateLength,
  ];
  return {
    joints: joints.map((s: number): AutoMovieVector3Tuple => line.at(s)),
    points: line.points,
    step: line.step,
    line,
    shape,
    ring,
    first,
    cap,
    pole,
    external: length,
    windows: humanDigitProfileWindows(profile, nailSize),
    nail: { ...plate, dorsal },
  };
}

/**
 * Spacing of a finger's centre line along its bones, mm.
 */
const FINGER_STEP: number = 0.25;

/**
 * A section's points at its knots: the four-guide ring
 * (`AutoMovieHumanDigitRing`, radial side, palmar, ulnar side and dorsal
 * guides) when the count allows four sectors of at least four spans, else
 * the two-half section; the uniform cubic B-spline of the controls read
 * where an interpolating consumer reads it, so the guides' jets survive.
 * Parameter shape: The section's shape, mm.
 * Parameter count: Control points.
 */
function sectionKnots(
  shape: IAutoMovieHumanDigitSection.IShape,
  count: number,
): [number, number][] {
  if (count % 4 !== 0 || count < 16)
    return humanDigitSectionKnots(shape, count);

  return sampleHumanDigitKnots(humanDigitRingControls(shape, count));
}

interface IOnBonesPlate {
  root: number;
  edge: number;
  width: number;
}
