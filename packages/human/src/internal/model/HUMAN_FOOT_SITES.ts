import type { AutoMovieHumanJointName } from "@automovie/interface";

import type { HumanFootSiteSpec } from "./HumanFootSiteSpec";

const INSTEP_EXTRA: readonly string[] = [
  "Subtalar",
  "Midfoot",
  "HalluxProximal",
  "Toe2Proximal",
  "Toe3Proximal",
  "Toe4Proximal",
  "Toe5Proximal",
];

/** Every plantar and dorsal foot site described as data so resolvers never parse site names. */
export const HUMAN_FOOT_SITES: Readonly<Partial<Record<string, HumanFootSiteSpec>>> = (() => {
  const entries: [string, HumanFootSiteSpec][] = [];
  for (const [Side, side] of [
    ["Left", "left"],
    ["Right", "right"],
  ] as const) {
    const j = (part: string): AutoMovieHumanJointName =>
      `${side}${part}` as AutoMovieHumanJointName;
    const base: readonly AutoMovieHumanJointName[] = [j("Foot"), j("HalluxDistal")];
    const instepJoints: readonly AutoMovieHumanJointName[] = [
      ...base,
      ...INSTEP_EXTRA.map(j),
    ];
    entries.push(
      [`heel${Side}`, { side, bone: j("Foot"), kind: "heel", joints: base }],
      [`ball${Side}`, { side, bone: j("Foot"), kind: "ball", joints: base }],
      [`sole${Side}`, { side, bone: j("Foot"), kind: "sole", joints: base }],
      [`instep${Side}`, { side, bone: j("Foot"), kind: "instep", joints: instepJoints }],
      [`footTop${Side}`, { side, bone: j("Foot"), kind: "instep", joints: instepJoints }],
      [`toe${Side}`, { side, bone: j("Toes"), kind: "toe", joints: [...base, j("HalluxProximal")] }],
    );
  }
  return Object.fromEntries(entries);
})();
