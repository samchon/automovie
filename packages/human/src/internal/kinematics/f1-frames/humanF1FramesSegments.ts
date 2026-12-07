import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Frames, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanF1Joints } from "../../../generation/AutoMovieHumanF1Joints";
import { AutoMovieHumanF1Landmarks } from "../../../generation/AutoMovieHumanF1Landmarks";
import { HUMAN_F1_FRAMES_AURICLE } from "./HUMAN_F1_FRAMES_AURICLE";
import { HUMAN_F1_FRAMES_BREAST_DEPTH } from "./HUMAN_F1_FRAMES_BREAST_DEPTH";
import { humanF1FaceCentresEye } from "../../native-body/f1-face-centres/humanF1FaceCentresEye";
import { humanF1FaceCentresMuzzle } from "../../native-body/f1-face-centres/humanF1FaceCentresMuzzle";
import { humanSegmentFrameFemur } from "../segment-frame/humanSegmentFrameFemur";
import { humanSegmentFrameForearm } from "../segment-frame/humanSegmentFrameForearm";
import { humanSegmentFrameFromXY } from "../segment-frame/humanSegmentFrameFromXY";
import { humanSegmentFrameFromYX } from "../segment-frame/humanSegmentFrameFromYX";
import { humanSegmentFrameFromYZ } from "../segment-frame/humanSegmentFrameFromYZ";
import { humanSegmentFrameHumerus } from "../segment-frame/humanSegmentFrameHumerus";
import { humanSegmentFrameParallel } from "../segment-frame/humanSegmentFrameParallel";
import { humanSegmentFrameUnit } from "../segment-frame/humanSegmentFrameUnit";


/**
 * Every segment parent-first, in the reference pose, by its rule.
 *
 * @param J The joint table the rules read; absent, f1's own at the reference pose.
 * @param L The landmark table the rules read; absent, f1's own at the reference pose.
 */
export function humanF1FramesSegments(
  J: IAutoMovieHumanF1Frames.IJointLandmarks = AutoMovieHumanF1Joints,
  L: IAutoMovieHumanF1Frames.ILandmarks = AutoMovieHumanF1Landmarks,
): IAutoMovieHumanF1Frames.ISegment[] {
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

  // The trunk's three frames: ISB's pelvis needs the iliac spines and its thorax the xiphoid, T8 and C7, none of which the skin shows.
  const pelvis: IAutoMovieHumanSegmentFrame = add(
    "pelvis",
    null,
    "Origin the hip centres' midpoint (de Leva's MIDH; ISB's own origin, the hip centre of one side, lies half the hip-centre separation along Z). Axes parallel to the figure's frame: ISB (Wu et al. 2002 2.3.1) sets them from the ASIS and PSIS, which the skin does not show, so the standing pelvic tilt is not measured.",
    humanSegmentFrameParallel([J.thigh[0], J.thigh[1], 0], {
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
    "Origin IJ (Wu et al. 2005 2.3.1). Axes parallel to the pelvis's: ISB's Y runs from the PX/T8 midpoint to the IJ/C7 midpoint, and the skin shows neither PX, T8 nor C7 (C7's reading was refused at -6.3 SD of ANSUR II cervicale height, below IJ), so the thoracic inclination is not measured.",
    humanSegmentFrameParallel(L.suprasternale, pelvis),
  );
  const head: IAutoMovieHumanSegmentFrame = add(
    "head",
    "thorax",
    "Origin the bitragion midpoint (Farkas 1994), tragion read at the tragus's crest. Axes parallel to the thorax's: the Frankfort plane needs orbitale, which the skin does not show, so the Frankfort plane is not measured.",
    humanSegmentFrameParallel(
      [L.tragion[0], L.tragion[1], 0],
      thorax,
    ),
  );
  add(
    "ear",
    "head",
    "Origin tragion. Y the auricle's long axis, from the plate path's first centre below the lobule to its last above the helix (`AutoMovieHumanF1Joints.plate`); Z the auricle's plane normal (AURICLE) made square to Y, out; X = Y x Z, forward.",
    humanSegmentFrameFromYZ(
      L.tragion,
      AutoMovieEngineSolidVector.sub(
        J.plate[J.plate.length - 1]!,
        J.plate[0]!,
      ),
      HUMAN_F1_FRAMES_AURICLE,
    ),
  );
  add(
    "nose",
    "head",
    "Origin subnasale. Y from subnasale to nasion (Farkas's nose height); Z the normal of the plane through nasion, subnasale and pronasale, (prn - sn) x (n - sn), to the right; X = Y x Z, forward.",
    humanSegmentFrameFromYZ(
      L.subnasale,
      AutoMovieEngineSolidVector.sub(L.nasion, L.subnasale),
      AutoMovieEngineSolidVector.cross(
        AutoMovieEngineSolidVector.sub(L.pronasale, L.subnasale),
        AutoMovieEngineSolidVector.sub(L.nasion, L.subnasale),
      ),
    ),
  );
  add(
    "eye",
    "head",
    "Origin the globe's centre. Z the canthal line, from endocanthion to exocanthion; X the head's X made square to Z, forward; Y = Z x X (`AutoMovieHumanF1FaceCentres.eye`).",
    humanF1FaceCentresEye(
      L.globe,
      L.endocanthion,
      L.exocanthion,
      head.axes[0],
    ),
  );
  add(
    "mouth",
    "head",
    "Origin the incisors' front, the lips' margin tissue behind stomion along the head's X; Z the head's Z made square to X; X the head's X (`AutoMovieHumanF1FaceCentres.muzzle`).",
    humanF1FaceCentresMuzzle(L.stomion, L.cheilion, head.axes[0], head.axes[2]).frame,
  );
  const normal: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(J.breastTip, J.breastRoot),
  );
  add(
    "breast",
    "thorax",
    "Origin the dome's top, BREAST_DEPTH along the skin's normal from the path's root (`AutoMovieHumanF1Joints.breastRoot`). X that normal, out; Y the thorax's Y made square to X; Z = X x Y.",
    humanSegmentFrameFromXY(
      AutoMovieEngineSolidVector.add(
        J.breastRoot,
        AutoMovieEngineSolidVector.scale(normal, HUMAN_F1_FRAMES_BREAST_DEPTH),
      ),
      normal,
      thorax.axes[1],
    ),
  );

  // The arm: ISB humerus option 1 and forearm from the read epicondyles and styloids; the hand from the third metacarpal.
  add(
    "humerus",
    "thorax",
    "Wu et al. 2005 2.3.4 option 1: origin GH (`upperarm`); Y from the epicondyles' midpoint to GH; X the normal of the GH-EL-EM plane, forward; Z = X x Y.",
    humanSegmentFrameHumerus(
      J.upperarm,
      L.epicondyleLateral,
      L.epicondyleMedial,
    ),
  );
  add(
    "forearm",
    "humerus",
    "Wu et al. 2005 2.3.6: Y from US to the epicondyles' midpoint; X the normal of the US-RS-midpoint plane, forward; Z = X x Y. Origin the elbow centre (`lowerarm`); ISB's origin US is a translation inside the segment.",
    humanSegmentFrameForearm(
      J.lowerarm,
      L.styloidUlnar,
      L.styloidRadial,
      L.epicondyleLateral,
      L.epicondyleMedial,
    ),
  );
  const hand: IAutoMovieHumanSegmentFrame = add(
    "hand",
    "forearm",
    "Wu et al. 2005 4.3.4, third metacarpal: Y from its head (`middle1`) to its base (`metacarpalBase`), proximal. Its sagittal plane is not palpable, so Z is the radial direction across the knuckles, from the fifth metacarpal head (`pinky1`) to the second (`index1`), made square to Y; X = Y x Z, volar. Origin the wrist centre (`hand`); ISB's origin is a translation inside the segment.",
    humanSegmentFrameFromYZ(
      J.hand,
      AutoMovieEngineSolidVector.sub(L.metacarpalBase, J.middle1),
      AutoMovieEngineSolidVector.sub(J.index1, J.pinky1),
    ),
  );
  const fingers: [string, AutoMovieVector3Tuple[]][] = [
    ["index", [J.index1, J.index2, J.index3, J.indexPad]],
    ["middle", [J.middle1, J.middle2, J.middle3, J.middlePad]],
    ["ring", [J.ring1, J.ring2, J.ring3, J.ringPad]],
    ["pinky", [J.pinky1, J.pinky2, J.pinky3, J.pinkyPad]],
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
          ") to it, proximal; Z the parent's Z made square to Y (the bone's sagittal plane is not palpable); X = Y x Z, volar. ISB's origin midway between base and head is a translation inside the segment.",
        humanSegmentFrameFromYZ(points[k]!, AutoMovieEngineSolidVector.sub(points[k]!, points[k + 1]!), z),
      );
      parent = name;
      z = frame.axes[2];
    }
  }
  const thumb: AutoMovieVector3Tuple[] = [
    J.thumb1,
    J.thumb2,
    J.thumb3,
    J.thumbPad,
  ];
  let thumbParent: string = "hand";
  let thumbX: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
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
          ? "the hand's ulnar direction (-Z) made square to Y, so the volar face turns toward the palm (Gray 1918: the first metacarpal's palmar surface faces medially)"
          : "the parent's X made square to Y") +
        "; Z = X x Y.",
      humanSegmentFrameFromYX(thumb[k]!, AutoMovieEngineSolidVector.sub(thumb[k]!, thumb[k + 1]!), thumbX),
    );
    thumbParent = name;
    thumbX = frame.axes[0];
  }

  // The leg: ISB femur from the read femoral epicondyles; the tibia and the foot by declared substitutes for the unread malleoli.
  add(
    "femur",
    "pelvis",
    "Wu et al. 2002 4.4: origin the hip centre (`thigh`); Y from the femoral epicondyles' midpoint to it; Z the medial-to-lateral epicondyle direction made square to Y; X = Y x Z.",
    humanSegmentFrameFemur(
      J.thigh,
      L.femoralEpicondyleLateral,
      L.femoralEpicondyleMedial,
    ),
  );
  add(
    "tibia",
    "femur",
    "Wu et al. 2002 3.3 with substitutes: the malleoli are refused, so IM is the ankle centre (`foot`), IC the knee centre (`calf`) and Z the femoral epicondyle line made square to the long axis (zero tibial torsion, as the removed leg frames declared). Y from the ankle centre to the knee centre; X = Y x Z. Origin the knee centre; ISB's origin IM is a translation inside the segment.",
    humanSegmentFrameFromYZ(
      J.calf,
      AutoMovieEngineSolidVector.sub(J.calf, J.foot),
      AutoMovieEngineSolidVector.sub(
        L.femoralEpicondyleLateral,
        L.femoralEpicondyleMedial,
      ),
    ),
  );
  const foot: IAutoMovieHumanSegmentFrame = add(
    "foot",
    "tibia",
    "Wu et al. 2002 3.4 sets the calcaneus frame equal to the tibia's at neutral; from the foot's own landmarks: origin the ankle centre (`foot`); Y the floor's normal (the sole stands flat on the floor in the reference); X from pternion to the second toe's MTP joint (`indextoe1`) made square to Y; Z = X x Y.",
    humanSegmentFrameFromYX(
      J.foot,
      [0, 1, 0],
      AutoMovieEngineSolidVector.sub(J.indextoe1, L.pternion),
    ),
  );
  const toes: [string, AutoMovieVector3Tuple[]][] = [
    ["bigtoe", [J.bigtoe1, J.bigtoe2, J.bigtoePad]],
    ["indextoe", [J.indextoe1, J.indextoe2, J.indextoePad]],
    ["middletoe", [J.middletoe1, J.middletoe2, J.middletoePad]],
    ["ringtoe", [J.ringtoe1, J.ringtoe2, J.ringtoePad]],
    ["littletoe", [J.littletoe1, J.littletoe2, J.littletoePad]],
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
          (k === 1
            ? toe +
              "Pad (the rig has two joints per toe, so the small toes' middle and distal phalanges are one segment)"
            : toe + "2") +
          ", distal; Y the parent's Y made square to X, dorsal; Z = X x Y. X forward and Y up as the foot's, so the toes' zero lies in line with the foot.",
        humanSegmentFrameFromXY(points[k]!, AutoMovieEngineSolidVector.sub(points[k + 1]!, points[k]!), y),
      );
      parent = name;
      y = frame.axes[1];
    }
  }
  return out;
}
