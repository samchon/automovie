import type { IHumanLayer } from "./IHumanLayer";

/** Degrees one resting breath adds. Authored: no study found measures the trunk in quiet breathing. */
const JOINTS: readonly IHumanLayer.IJoint[] = [
  { bone: "spine", flexion: -0.5, abduction: 0, twist: 0 },
  { bone: "chest", flexion: -1.5, abduction: 0, twist: 0 },
  { bone: "upperChest", flexion: -1, abduction: 0, twist: 0 },
  { bone: "leftShoulder", flexion: 0, abduction: 1, twist: 0 },
  { bone: "rightShoulder", flexion: 0, abduction: 1, twist: 0 },
];

/** How the trunk stands with so much air in it, counted in resting breaths. */
export function breathJoints(depth: number): readonly IHumanLayer.IJoint[] {
  return JOINTS.map(({ bone, flexion, abduction, twist }) =>
    ({ bone, flexion: flexion * depth, abduction: abduction * depth, twist: twist * depth }));
}
