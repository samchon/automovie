type IOwnerClassification =
  | { readonly kind: "trunk" }
  | { readonly kind: "headMass" }
  | { readonly kind: "headFeature" }
  | { readonly kind: "arm"; readonly side: "left" | "right" }
  | { readonly kind: "finger"; readonly side: "left" | "right"; readonly digit: string }
  | { readonly kind: "leg"; readonly side: "left" | "right" }
  | { readonly kind: "foot"; readonly side: "left" | "right" }
  | { readonly kind: "toe"; readonly side: "left" | "right"; readonly num: number };

export function classifyOwner(raw: string): IOwnerClassification | null {
  let owner: string = raw.endsWith(".nail") ? raw.slice(0, -5) : raw;
  const mirrored: boolean = owner.endsWith(".mirror");
  if (mirrored) owner = owner.slice(0, -7);
  const mirrorSide: "left" | "right" = mirrored ? "left" : "right";

  if (owner === "trunk") return { kind: "trunk" };
  if (owner === "head.mass" || owner === "head") return { kind: "headMass" };
  if (
    owner === "nose" ||
    owner === "nose.columella" ||
    owner.startsWith("nose.") ||
    owner === "lips" ||
    owner === "eyelid" ||
    owner.startsWith("eyelid.") ||
    owner === "auricle" ||
    owner.startsWith("auricle.") ||
    owner === "eye.pocket" ||
    owner.startsWith("eye.pocket.") ||
    owner.startsWith("mouth.")
  ) {
    return { kind: "headFeature" };
  }
  if (owner === "arm.left" || owner === "arm.right") {
    return { kind: "arm", side: owner.endsWith(".left") ? "left" : "right" };
  }
  if (owner === "arm" || owner === "root.arm" || owner === "hand") {
    return { kind: "arm", side: mirrorSide };
  }
  if (owner.startsWith("finger.")) {
    const parts: string[] = owner.split(".");
    if (parts[1] === "left" || parts[1] === "right") {
      return { kind: "finger", side: parts[1], digit: parts[2] ?? "index" };
    }
    return { kind: "finger", side: mirrorSide, digit: parts[1] ?? "index" };
  }
  if (owner === "leg.left" || owner === "leg.right") {
    return { kind: "leg", side: owner.endsWith(".left") ? "left" : "right" };
  }
  if (owner === "leg" || owner === "band.leg") {
    return { kind: "leg", side: mirrorSide };
  }
  if (owner === "leg.left.foot" || owner === "leg.right.foot") {
    return { kind: "foot", side: owner.includes(".left.") ? "left" : "right" };
  }
  if (owner === "foot") {
    return { kind: "foot", side: mirrorSide };
  }
  if (owner.startsWith("toe.")) {
    const parts: string[] = owner.split(".");
    if (parts[1] === "left" || parts[1] === "right") {
      return { kind: "toe", side: parts[1], num: Number(parts[2] ?? "1") };
    }
    return { kind: "toe", side: mirrorSide, num: Number(parts[1] ?? "1") };
  }
  return null;
}
