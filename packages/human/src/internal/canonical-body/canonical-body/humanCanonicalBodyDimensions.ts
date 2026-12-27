import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFigureBone,
  IAutoMovieHumanFingerGirths,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_EYE_GLOBE_MEAN } from "../../head/eye-globe/HUMAN_EYE_GLOBE_MEAN";
import { HUMAN_JOINT_TABLE } from "../../model/HUMAN_JOINT_TABLE";
import type { IHumanJointRecord } from "../../model/IHumanJointRecord";
import type { IHumanRigPlacement } from "../../model/IHumanRigPlacement";
import { humanCanonicalBodyDigitRadii } from "./humanCanonicalBodyDigitRadii";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

/** Native bind points and drawing dimensions in forward/up/left metres. */
export function humanCanonicalBodyDimensions(
  { measures, head, fingers, anatomy }: IHumanRigPlacement,
  scale: number,
): IBind[] {
  function girth(millimetres: number): number {
    return millimetres / 1000 / (2 * Math.PI);
  }
  const headRadius: number = girth(head.circumference);
  const wristRadius = girth(measures.wristCircumference);
  const digitsOf = (
    girths: IAutoMovieHumanFingerGirths,
  ): Readonly<Record<string, number>> =>
    humanCanonicalBodyDigitRadii(
      measures.sex,
      measures.handCircumference,
      girths,
    );
  const digits = {
    left: digitsOf(fingers.left),
    right: digitsOf(fingers.right),
  };
  const sections: Record<string, IAutoMovieFigureBone.ISection> = {
    head: {
      breadth: head.length * head.cephalicIndex / 1e5,
      depth: head.length / 1000,
    },
    chest: {
      breadth: measures.chestBreadth / 1000,
      depth: measures.chestDepth / 1000,
    },
    spine: {
      breadth: measures.waistBreadth / 1000,
      depth: measures.waistDepth / 1000,
      height: measures.waistHeight / 1000,
    },
    hips: {
      breadth: measures.hipBreadth / 1000,
      depth: measures.buttockDepth / 1000,
    },
  };
  function recordOf(bone: string): IHumanJointRecord {
    const record: IHumanJointRecord | undefined = HUMAN_JOINT_TABLE.get(bone);
    if (record === undefined)
      throw new Error(`The joint table has no row for ${bone}.`);
    return record;
  }
  function radius(record: IHumanJointRecord): number {
    const { bone, part, side, toeIndex } = record;
    if (bone === "hips") return girth(measures.hipCircumference);
    if (bone === "spine") return girth(measures.waistCircumference);
    if (bone === "chest") return girth(measures.chestCircumference);
    if (bone === "neck" || bone === "atlas")
      return girth(measures.neckCircumference);
    if (bone === "head") return headRadius;
    // ESTIMATE without a source: about a mandibular ramus' half breadth. The
    // figure draws no jaw part and no collider reads it.
    if (bone === "jaw") return 0.12 * headRadius;
    // The rig is the same for every eyeball, and the drawn globe is the person's own.
    if (part === "Eye") return HUMAN_EYE_GLOBE_MEAN.radial / 1000;
    if (part === "Shoulder" || part === "Scapula" || part === "UpperArm")
      return girth(measures.axillaryArmCircumference);
    if (part === "LowerArm") return girth(measures.forearmCircumference);
    if (part === "Hand") return girth(measures.handCircumference);
    if (part === "UpperLeg") return girth(measures.thighCircumference);
    if (part === "LowerLeg") return girth(measures.calfCircumference);
    if (part === "Foot" || part === "Subtalar")
      return girth(measures.ankleCircumference);
    // ESTIMATE without a source: the ball's section is wider than deep, so
    // the depth the forefoot is drawn with takes less than the radius of a
    // circle of the ball's girth. It sets the forefoot's height alone; its
    // breadth is the measured ball's.
    if (part === "Midfoot")
      return 0.8 * girth(measures.ballOfFootCircumference);
    if (toeIndex !== null && side !== null)
      return anatomy.toeRadii[side][toeIndex]! * scale;
    return digits[side ?? "left"][part]!;
  }
  return anatomy.bones.map(
    (b): IBind => {
      const record: IHumanJointRecord = recordOf(b.bone);
      const footSide: "left" | "right" | null = record.part === "Foot" ? record.side : null;
      return {
        bone: b.bone,
        parent: b.parent,
        position: AutoMovieGeometryVector3.scale(humanCanonicalBodyVector(b.position), scale),
        tip:
          b.tip === null
            ? null
            : AutoMovieGeometryVector3.scale(humanCanonicalBodyVector(b.tip), scale),
        radius: radius(record),
        ...(record.part === "Hand" ? { wristRadius } : {}),
        ...(Object.hasOwn(sections, b.bone) ? { section: sections[b.bone]! } : {}),
        ...(footSide !== null
          ? {
              heel: AutoMovieGeometryVector3.scale(
                humanCanonicalBodyVector(anatomy.heels[footSide]),
                scale,
              ),
              heelMiddle: AutoMovieGeometryVector3.scale(
                humanCanonicalBodyVector(anatomy.heelMiddles[footSide]),
                scale,
              ),
              heelBreadth: measures.heelBreadth / 1000,
              ballMiddle: AutoMovieGeometryVector3.scale(
                humanCanonicalBodyVector(anatomy.ballMiddles[footSide]),
                scale,
              ),
              ballBreadth: anatomy.ballBreadths[footSide] * scale,
            }
          : {}),
      };
    },
  );
}

interface IBind {
  wristRadius?: number;
  section?: IAutoMovieFigureBone.ISection;
  bone: string;
  parent: string | null;
  position: IAutoMovieVector3;
  tip: IAutoMovieVector3 | null;
  radius: number;
  heel?: IAutoMovieVector3;
  heelMiddle?: IAutoMovieVector3;
  heelBreadth?: number;
  ballMiddle?: IAutoMovieVector3;
  ballBreadth?: number;
}
