import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

type Part = Reader.IContact["part"];

const LIMBS: ReadonlyMap<Bone, Part> = new Map((["left", "right"] as const).flatMap((side) =>
  (["Hand", "LowerArm", "UpperArm", "UpperLeg", "LowerLeg", "Foot"] as const).map((part) => [`${side}${part}`, `${side}${part}`] as const)));

/** The contact part that a touching bone belongs to, a trunk by the side that touches. */
export function bodyPart(bone: Bone, behind: boolean): Part {
  const limb: Part | undefined = LIMBS.get(bone);
  if (limb) return limb;
  if (bone === "head" || bone === "neck") return "head";
  if (behind) return "back";
  return bone === "hips" ? "seat" : "chest";
}
