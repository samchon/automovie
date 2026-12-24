import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Dempster's mass fractions (Winter, table 4.1) with the polygon head/neck split. */
export function humanMassGroups(
  hands: readonly AutoMovieHumanoidBone[][],
): IBuildGroup[] {
  // Each group of rig bones shares one Dempster share by collider volume.
  const groups: IBuildGroup[] = [
    { share: 0.142, bones: ["hips"] },
    { share: 0.139, bones: ["spine"] },
    { share: 0.216, bones: ["chest"] },
    { share: 0.081 - 0.0694, bones: ["neck"] },
    { share: 0.0694, bones: ["head"] },
  ];
  for (const side of ["left", "right"] as const) {
    const b = (name: string): AutoMovieHumanoidBone => (side +
      name) as AutoMovieHumanoidBone;
    const hand = hands[side === "left" ? 0 : 1]!;
    groups.push(
      { share: 0.028, bones: [b("UpperArm")] },
      { share: 0.016, bones: [b("LowerArm")] },
      { share: 0.006, bones: hand },
      { share: 0.1, bones: [b("UpperLeg")] },
      { share: 0.0465, bones: [b("LowerLeg")] },
      { share: 0.0145, bones: [b("Foot"), b("Toes")] },
    );
  }
  return groups;
}

interface IBuildGroup {
  share: number;
  bones: AutoMovieHumanoidBone[];
}
