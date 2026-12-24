import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodySources,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import type { IHumanBodyDefinition } from "../../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanCanonicalBodyDigitRadii } from "./humanCanonicalBodyDigitRadii";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

/** Native bind points and drawing dimensions in forward/up/left metres. */
export function humanCanonicalBodyDimensions(
  definition: IHumanBodyDefinition,
  sources: IAutoMovieHumanBodySources.IOriginal,
  anatomy: Omit<AutoMovieHumanCanonicalBind.IOutput, "earRayOffset">,
  scale: number,
  calipers: "observed" | "resolved" = "observed",
): IBind[] {
  const { params, measures } = definition;
  function girth(millimetres: number): number {
    return millimetres / 1000 / (2 * Math.PI);
  }
  const headRadius: number = girth(params.head.circumference);
  const wristRadius = girth(measures.wristCircumference);
  const hands = sources.limbs.arms;
  const left = humanCanonicalBodyDigitRadii(
    measures.sex,
    hands.left.length / hands.scale,
  );
  const right = hands.left.length === hands.right.length
    ? left
    : humanCanonicalBodyDigitRadii(
        measures.sex,
        hands.right.length / hands.scale,
      );
  // A single observed caliper also constrains the inferred companion
  // dimension. The registered polygon requires both axes for a section.
  // Stock drawings without observations use the original girth rings.
  const sections: Record<string, IAutoMovieResolveHumanoidRingModules.ISection> = {
    head: {
      breadth: params.head.length * params.head.cephalicIndex / 1e5,
      depth: params.head.length / 1000,
    },
  };
  if (calipers === "resolved" || definition.sections.chest)
    sections.chest = {
      breadth: measures.chestBreadth / 1000,
      depth: measures.chestDepth / 1000,
    };
  if (calipers === "resolved" || definition.sections.waist)
    sections.spine = {
      breadth: measures.waistBreadth / 1000,
      depth: measures.waistDepth / 1000,
      height: measures.waistHeight / 1000,
    };
  if (calipers === "resolved" || definition.sections.hip)
    sections.hips = {
      breadth: measures.hipBreadth / 1000,
      depth: measures.buttockDepth / 1000,
    };
  function radius(bone: string): number {
    const part: string = bone.replace(/^(left|right)/u, "");
    if (bone === "hips") return girth(measures.hipCircumference);
    if (bone === "spine") return girth(measures.waistCircumference);
    if (bone === "chest") return girth(measures.chestCircumference);
    if (bone === "neck" || bone === "atlas")
      return girth(measures.neckCircumference);
    if (bone === "head") return headRadius;
    // ESTIMATE without a source: about a mandibular ramus' half breadth. The
    // figure draws no jaw part and no collider reads it.
    if (bone === "jaw") return 0.12 * headRadius;
    // The adult globe is 24 mm across in either sex (Bekerman, Gottlieb and
    // Vaiman 2014, J. Ophthalmol. 503645).
    if (part === "Eye") return 0.012;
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
    const toe: RegExpExecArray | null = /^(left|right)(?:Hallux|Toe(\d))/u.exec(
      bone,
    );
    if (toe !== null)
      return anatomy.toeRadii[toe[1] as "left" | "right"][toe[2] === undefined ? 0 : Number(toe[2]) - 1]! *
        scale;
    return (bone.startsWith("left") ? left : right)[part]!;
  }
  return anatomy.bones.map(
    (b): IBind => ({
      bone: b.bone,
      parent: b.parent,
      position: AutoMovieGeometryVector3.scale(humanCanonicalBodyVector(b.position), scale),
      tip:
        b.tip === null
          ? null
          : AutoMovieGeometryVector3.scale(humanCanonicalBodyVector(b.tip), scale),
      radius: radius(b.bone),
      ...(b.bone.endsWith("Hand") ? { wristRadius } : {}),
      ...(Object.hasOwn(sections, b.bone) ? { section: sections[b.bone]! } : {}),
      ...(b.bone === "leftFoot" || b.bone === "rightFoot"
        ? {
            heel: AutoMovieGeometryVector3.scale(
              humanCanonicalBodyVector(
                anatomy.heels[b.bone === "leftFoot" ? "left" : "right"],
              ),
              scale,
            ),
            heelMiddle: AutoMovieGeometryVector3.scale(
              humanCanonicalBodyVector(
                anatomy.heelMiddles[b.bone === "leftFoot" ? "left" : "right"],
              ),
              scale,
            ),
            heelBreadth: measures.heelBreadth / 1000,
            ballMiddle: AutoMovieGeometryVector3.scale(
              humanCanonicalBodyVector(
                anatomy.ballMiddles[b.bone === "leftFoot" ? "left" : "right"],
              ),
              scale,
            ),
            ballBreadth: anatomy.ballBreadths[b.bone === "leftFoot" ? "left" : "right"] * scale,
          }
        : {}),
    }),
  );
}

interface IBind {
  wristRadius?: number;
  section?: IAutoMovieResolveHumanoidRingModules.ISection;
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
