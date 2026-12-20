import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameFemur } from "../../kinematics/segment-frame/humanSegmentFrameFemur";
import { humanSegmentFrameForearm } from "../../kinematics/segment-frame/humanSegmentFrameForearm";
import { humanSegmentFrameFromXY } from "../../kinematics/segment-frame/humanSegmentFrameFromXY";
import { humanSegmentFrameFromYX } from "../../kinematics/segment-frame/humanSegmentFrameFromYX";
import { humanSegmentFrameFromYZ } from "../../kinematics/segment-frame/humanSegmentFrameFromYZ";
import { humanSegmentFrameHumerus } from "../../kinematics/segment-frame/humanSegmentFrameHumerus";
import { humanSegmentFrameParallel } from "../../kinematics/segment-frame/humanSegmentFrameParallel";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IAutoMovieHumanF1Frames } from "../f1-contracts/IAutoMovieHumanF1Frames";
import type { IHumanSegmentFrameParams } from "./IHumanSegmentFrameParams";

/**
 * Build the parent-first anatomical segment-frame tree in right-handed figure
 * coordinates (+X forward, +Y superior/proximal per ISB, +Z right/lateral).
 *
 * Scientific and anatomical basis:
 * - Pelvis, femur, tibia, and foot follow ISB Part I (Wu et al. 2002, J.
 *   Biomech. 35, 543-548), using de Leva's MIDH midpoint for the pelvic origin
 *   and documented skin-landmark substitutes where subcutaneous iliac spines
 *   or malleoli are not observable on bare skin (`Source` for axes, `Own` for
 *   specimen landmarks).
 * - Thorax, humerus (Option 1), forearm, third-metacarpal hand, and phalangeal
 *   chains follow ISB Part II (Wu et al. 2005, J. Biomech. 38, 981-992); the
 *   first metacarpal (thumb) aligns palmar +X with the hand's ulnar (-Z)
 *   direction per Gray (1918).
 * - Head (bitragion midpoint) and nose (subnasale-nasion-pronasale) follow
 *   Farkas (1994) anthropometry (`Source`).
 * - Eye and mouth frames are injected via caller-supplied face-centre builders
 *   so head-wall soft-tissue parameters remain decoupled from skeleton framing.
 * - Ear (auricle plane) and breast (axial root depth) take injectable
 *   `IHumanSegmentFrameParams` (`Own` / `ESTIMATE` provisional single-specimen
 *   priors until multi-subject imaging calibrates them).
 *
 * Every emitted frame is guaranteed orthonormal and right-handed (`det(A) = +1`,
 * `A^T A = I`) by Gram-Schmidt orthogonalization in `humanSegmentFrame*`.
 *
 * @param joints Anatomical joint-centre and path-datum coordinates, mm.
 * @param landmarks Surface/bony landmark coordinates, mm.
 * @param params Injectable auricle normal and breast origin depth parameters.
 * @param buildEyeFrame Builder for the orbital segment frame from globe, canthi, and head +X.
 * @param buildMouthFrame Builder for the oral segment frame from stomion, cheilion, and head axes.
 * @returns Parent-first list of named segment frames with parent links and anatomical rules.
 */
export function buildHumanSegmentFrames(
  joints: IAutoMovieHumanF1Frames.IJointLandmarks,
  landmarks: IAutoMovieHumanF1Frames.ILandmarks,
  params: IHumanSegmentFrameParams,
  buildEyeFrame: (
    globe: AutoMovieVector3Tuple,
    endocanthion: AutoMovieVector3Tuple,
    exocanthion: AutoMovieVector3Tuple,
    headForward: AutoMovieVector3Tuple,
  ) => IAutoMovieHumanSegmentFrame,
  buildMouthFrame: (
    stomion: AutoMovieVector3Tuple,
    cheilion: AutoMovieVector3Tuple,
    headForward: AutoMovieVector3Tuple,
    headRight: AutoMovieVector3Tuple,
  ) => IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanF1Frames.ISegment[] {
  if (!(params.breastOriginDepthMm > 0))
    throw new Error("segment frames require positive breastOriginDepthMm");
  if (AutoMovieGeometrySolidVector.norm(params.auriclePlaneNormal) === 0)
    throw new Error("segment frames require non-zero auriclePlaneNormal");
  if (joints.plate.length < 2)
    throw new Error("segment frames require at least two auricle plate centres");

  const out: IAutoMovieHumanF1Frames.ISegment[] = [];
  function add(
    name: string,
    parent: string | null,
    rule: string,
    frame: IAutoMovieHumanSegmentFrame,
  ): IAutoMovieHumanSegmentFrame {
    out.push({ name, parent, rule, frame });
    return frame;
  }

  // Trunk frames: ISB pelvis (Wu et al. 2002 2.3.1), thorax (Wu et al. 2005 2.3.1),
  // and Farkas (1994) bitragion head frame, parallel to figure axes where deep bony
  // landmarks (ASIS/PSIS, PX/T8/C7, orbitale) are absent from bare skin.
  const pelvis: IAutoMovieHumanSegmentFrame = add(
    "pelvis",
    null,
    "Origin the hip centres' midpoint (de Leva's MIDH; ISB's own origin, the hip centre of one side, lies half the hip-centre separation along Z). Axes parallel to the figure's frame: ISB (Wu et al. 2002 2.3.1) sets them from the ASIS and PSIS, which the skin does not show, so the standing pelvic tilt is not measured.",
    humanSegmentFrameParallel([joints.thigh[0], joints.thigh[1], 0], {
      origin: [0, 0, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    }),
  );
  const thorax: IAutoMovieHumanSegmentFrame = add(
    "thorax",
    "pelvis",
    "Origin IJ (Wu et al. 2005 2.3.1). Axes parallel to the pelvis's: ISB's Y runs from the PX/T8 midpoint to the IJ/C7 midpoint, and the skin shows neither PX, T8 nor C7, so the thoracic inclination is not measured.",
    humanSegmentFrameParallel(landmarks.suprasternale, pelvis),
  );
  const head: IAutoMovieHumanSegmentFrame = add(
    "head",
    "thorax",
    "Origin the bitragion midpoint (Farkas 1994), tragion read at the tragus's crest. Axes parallel to the thorax's: the Frankfort plane needs orbitale, which the skin does not show, so the Frankfort plane is not measured.",
    humanSegmentFrameParallel(
      [landmarks.tragion[0], landmarks.tragion[1], 0],
      thorax,
    ),
  );
  add(
    "ear",
    "head",
    "Origin tragion. Y the auricle's long axis, from the plate path's first centre below the lobule to its last above the helix; Z the injected auricle plane normal made square to Y, out; X = Y x Z, forward.",
    humanSegmentFrameFromYZ(
      landmarks.tragion,
      AutoMovieGeometrySolidVector.sub(
        joints.plate[joints.plate.length - 1]!,
        joints.plate[0]!,
      ),
      params.auriclePlaneNormal,
    ),
  );
  add(
    "nose",
    "head",
    "Origin subnasale. Y from subnasale to nasion (Farkas's nose height); Z the normal of the plane through nasion, subnasale and pronasale, (prn - sn) x (n - sn), to the right; X = Y x Z, forward.",
    humanSegmentFrameFromYZ(
      landmarks.subnasale,
      AutoMovieGeometrySolidVector.sub(landmarks.nasion, landmarks.subnasale),
      AutoMovieGeometrySolidVector.cross(
        AutoMovieGeometrySolidVector.sub(landmarks.pronasale, landmarks.subnasale),
        AutoMovieGeometrySolidVector.sub(landmarks.nasion, landmarks.subnasale),
      ),
    ),
  );
  add(
    "eye",
    "head",
    "Origin the globe's centre. Z the canthal line, from endocanthion to exocanthion; X the head's X made square to Z, forward; Y = Z x X.",
    buildEyeFrame(
      landmarks.globe,
      landmarks.endocanthion,
      landmarks.exocanthion,
      head.axes[0],
    ),
  );
  add(
    "mouth",
    "head",
    "Origin behind stomion along the head's X by the lip margin tissue thickness; Z the head's Z made square to X; X the head's X.",
    buildMouthFrame(
      landmarks.stomion,
      landmarks.cheilion,
      head.axes[0],
      head.axes[2],
    ),
  );
  const breastNormal: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.sub(joints.breastTip, joints.breastRoot),
  );
  add(
    "breast",
    "thorax",
    "Origin the dome's top, breastOriginDepthMm along the skin's normal from the path's root. X that normal, out; Y the thorax's Y made square to X; Z = X x Y.",
    humanSegmentFrameFromXY(
      AutoMovieGeometrySolidVector.add(
        joints.breastRoot,
        AutoMovieGeometrySolidVector.scale(breastNormal, params.breastOriginDepthMm),
      ),
      breastNormal,
      thorax.axes[1],
    ),
  );

  // Upper limb: ISB humerus Option 1, forearm, third-metacarpal hand, fingers, and thumb.
  add(
    "humerus",
    "thorax",
    "Wu et al. 2005 2.3.4 option 1: origin GH (upperarm); Y from the epicondyles' midpoint to GH; X the normal of the GH-EL-EM plane, forward; Z = X x Y.",
    humanSegmentFrameHumerus(
      joints.upperarm,
      landmarks.epicondyleLateral,
      landmarks.epicondyleMedial,
    ),
  );
  add(
    "forearm",
    "humerus",
    "Wu et al. 2005 2.3.6: Y from US to the epicondyles' midpoint; X the normal of the US-RS-midpoint plane, forward; Z = X x Y. Origin the elbow centre (lowerarm); ISB's origin US is a translation inside the segment.",
    humanSegmentFrameForearm(
      joints.lowerarm,
      landmarks.styloidUlnar,
      landmarks.styloidRadial,
      landmarks.epicondyleLateral,
      landmarks.epicondyleMedial,
    ),
  );
  const hand: IAutoMovieHumanSegmentFrame = add(
    "hand",
    "forearm",
    "Wu et al. 2005 4.3.4, third metacarpal: Y from its head (middle1) to its base (metacarpalBase), proximal. Z is the radial direction across the knuckles, from fifth metacarpal head (pinky1) to second (index1), made square to Y; X = Y x Z, volar. Origin the wrist centre (hand).",
    humanSegmentFrameFromYZ(
      joints.hand,
      AutoMovieGeometrySolidVector.sub(landmarks.metacarpalBase, joints.middle1),
      AutoMovieGeometrySolidVector.sub(joints.index1, joints.pinky1),
    ),
  );
  const fingers: readonly (readonly [string, readonly AutoMovieVector3Tuple[]])[] =
    [
      ["index", [joints.index1, joints.index2, joints.index3, joints.indexPad]],
      [
        "middle",
        [joints.middle1, joints.middle2, joints.middle3, joints.middlePad],
      ],
      ["ring", [joints.ring1, joints.ring2, joints.ring3, joints.ringPad]],
      ["pinky", [joints.pinky1, joints.pinky2, joints.pinky3, joints.pinkyPad]],
    ];
  for (const [finger, points] of fingers) {
    let parent: string = "hand";
    let z: AutoMovieVector3Tuple = hand.axes[2];
    for (const [k, bone] of (
      ["proximal", "middle", "distal"] as const
    ).entries()) {
      const name: string = finger + "." + bone;
      const frame: IAutoMovieHumanSegmentFrame = add(
        name,
        parent,
        "Wu et al. 2005 4.3.5: origin the proximal joint (" +
          finger +
          (k + 1) +
          "); Y from the distal joint (" +
          (k === 2 ? finger + "Pad, the pad's far point" : finger + (k + 2)) +
          ") to it, proximal; Z the parent's Z made square to Y; X = Y x Z, volar.",
        humanSegmentFrameFromYZ(
          points[k]!,
          AutoMovieGeometrySolidVector.sub(points[k]!, points[k + 1]!),
          z,
        ),
      );
      parent = name;
      z = frame.axes[2];
    }
  }
  const thumb: readonly AutoMovieVector3Tuple[] = [
    joints.thumb1,
    joints.thumb2,
    joints.thumb3,
    joints.thumbPad,
  ];
  let thumbParent: string = "hand";
  let thumbX: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    hand.axes[2],
    -1,
  );
  for (const [k, bone] of (
    ["metacarpal", "proximal", "distal"] as const
  ).entries()) {
    const name: string = "thumb." + bone;
    const frame: IAutoMovieHumanSegmentFrame = add(
      name,
      thumbParent,
      "Origin the proximal joint (thumb" +
        (k + 1) +
        "); Y from the distal joint (" +
        (k === 2 ? "thumbPad" : "thumb" + (k + 2)) +
        ") to it, proximal; X " +
        (k === 0
          ? "the hand's ulnar direction (-Z) made square to Y, so the volar face turns toward the palm (Gray 1918)"
          : "the parent's X made square to Y") +
        "; Z = X x Y.",
      humanSegmentFrameFromYX(
        thumb[k]!,
        AutoMovieGeometrySolidVector.sub(thumb[k]!, thumb[k + 1]!),
        thumbX,
      ),
    );
    thumbParent = name;
    thumbX = frame.axes[0];
  }

  // Lower limb: ISB femur, tibia (zero tibial torsion substitute for unobservable malleoli),
  // floor-level foot, and two-segment toes aligned with foot frame.
  add(
    "femur",
    "pelvis",
    "Wu et al. 2002 4.4: origin the hip centre (thigh); Y from the femoral epicondyles' midpoint to it; Z the medial-to-lateral epicondyle direction made square to Y; X = Y x Z.",
    humanSegmentFrameFemur(
      joints.thigh,
      landmarks.femoralEpicondyleLateral,
      landmarks.femoralEpicondyleMedial,
    ),
  );
  add(
    "tibia",
    "femur",
    "Wu et al. 2002 3.3 with substitutes: IM is the ankle centre (foot), IC the knee centre (calf), and Z the femoral epicondyle line made square to the long axis (zero tibial torsion). Y from ankle centre to knee centre; X = Y x Z. Origin the knee centre.",
    humanSegmentFrameFromYZ(
      joints.calf,
      AutoMovieGeometrySolidVector.sub(joints.calf, joints.foot),
      AutoMovieGeometrySolidVector.sub(
        landmarks.femoralEpicondyleLateral,
        landmarks.femoralEpicondyleMedial,
      ),
    ),
  );
  const foot: IAutoMovieHumanSegmentFrame = add(
    "foot",
    "tibia",
    "Wu et al. 2002 3.4 standing foot frame: origin the ankle centre (foot); Y the floor normal; X from pternion to second toe MTP (indextoe1) made square to Y; Z = X x Y.",
    humanSegmentFrameFromYX(
      joints.foot,
      [0, 1, 0],
      AutoMovieGeometrySolidVector.sub(joints.indextoe1, landmarks.pternion),
    ),
  );
  const toes: readonly (readonly [string, readonly AutoMovieVector3Tuple[]])[] =
    [
      ["bigtoe", [joints.bigtoe1, joints.bigtoe2, joints.bigtoePad]],
      ["indextoe", [joints.indextoe1, joints.indextoe2, joints.indextoePad]],
      [
        "middletoe",
        [joints.middletoe1, joints.middletoe2, joints.middletoePad],
      ],
      ["ringtoe", [joints.ringtoe1, joints.ringtoe2, joints.ringtoePad]],
      [
        "littletoe",
        [joints.littletoe1, joints.littletoe2, joints.littletoePad],
      ],
    ];
  for (const [toe, points] of toes) {
    let parent: string = "foot";
    let y: AutoMovieVector3Tuple = foot.axes[1];
    for (const [k, bone] of (["proximal", "distal"] as const).entries()) {
      const name: string = toe + "." + bone;
      const frame: IAutoMovieHumanSegmentFrame = add(
        name,
        parent,
        "Origin the proximal joint (" +
          toe +
          (k + 1) +
          "); X along the bone to " +
          (k === 1 ? toe + "Pad" : toe + "2") +
          ", distal; Y the parent's Y made square to X, dorsal; Z = X x Y.",
        humanSegmentFrameFromXY(
          points[k]!,
          AutoMovieGeometrySolidVector.sub(points[k + 1]!, points[k]!),
          y,
        ),
      );
      parent = name;
      y = frame.axes[1];
    }
  }
  return out;
}
