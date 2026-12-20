import type { IAutoMovieResolveHumanoidRingModules } from "@automovie/interface";

/** Synthetic bind centres in metres for a polygon without a surface archive. */
export function ringBones(): IAutoMovieResolveHumanoidRingModules.IBone[] {
  const bones: IAutoMovieResolveHumanoidRingModules.IBone[] = [];
  function add(
    bone: string,
    parent: string | null,
    position: IAutoMovieResolveHumanoidRingModules.IBone["position"],
    radius: number,
    tip: IAutoMovieResolveHumanoidRingModules.IBone["tip"] = null,
  ): void {
    bones.push({ bone, parent, position, radius, tip });
  }
  add("hips", null, [0, 0.9, 0], 0.08);
  add("spine", "hips", [0, 1.1, 0], 0.07);
  add("chest", "spine", [0, 1.3, 0], 0.08);
  add("neck", "chest", [0, 1.5, 0], 0.04);
  add("head", "neck", [0, 1.6, 0], 0.08, [0, 1.78, 0]);
  for (const side of ["left", "right"]) {
    const sign: number = side === "left" ? 1 : -1;
    add(side + "UpperArm", "chest", [0, 1.4, sign * 0.2], 0.04);
    add(side + "LowerArm", side + "UpperArm", [0.25, 1.35, sign * 0.3], 0.04);
    add(side + "Hand", side + "LowerArm", [0.45, 1.3, sign * 0.3], 0.04);
    for (const [index, finger] of ["Index", "Middle", "Ring", "Little"].entries()) {
      const z: number = sign * (0.25 + index * 0.03);
      add(side + finger + "Proximal", side + "Hand", [0.55, 1.3, z], 0.01, [0.65, 1.3, z]);
    }
    add(side + "UpperLeg", "hips", [0, 0.9, sign * 0.1], 0.06);
    add(side + "LowerLeg", side + "UpperLeg", [0, 0.5, sign * 0.1], 0.05);
    add(side + "Subtalar", side + "LowerLeg", [0, 0.1, sign * 0.1], 0.04);
    add(side + "Midfoot", side + "Subtalar", [0.1, 0.07, sign * 0.1], 0.04);
    for (const [index, toe] of ["ToeA", "ToeB"].entries()) {
      const z: number = sign * (0.08 + index * 0.04);
      add(side + toe, side + "Midfoot", [0.25, 0.05, z], 0.015, [0.3, 0.05, z]);
    }
  }
  return bones;
}
