import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import type { IHumanJointRecord } from "./IHumanJointRecord";
import { humanBranches } from "./humanBranches";

/** Segment frame key by side-independent anatomical role. */
const SEGMENTS: Readonly<Record<string, string>> = {
  hips: "pelvis",
  spine: "spine",
  chest: "chest",
  upperChest: "chest",
  neck: "thorax",
  head: "head",
  Shoulder: "clavicle",
  UpperArm: "humerus",
  LowerArm: "forearm",
  Hand: "hand",
  UpperLeg: "femur",
  LowerLeg: "tibia",
  Foot: "foot",
  Toes: "foot",
  ThumbMetacarpal: "thumb.metacarpal",
  ThumbProximal: "thumb.proximal",
  ThumbDistal: "thumb.distal",
  ...Object.fromEntries(
    ([["Index", "index"], ["Middle", "middle"], ["Ring", "ring"], ["Little", "pinky"]] as const).flatMap(
      ([digit, role]): [string, string][] => [
        [`${digit}Proximal`, `${role}.proximal`],
        [`${digit}Intermediate`, `${role}.middle`],
        [`${digit}Distal`, `${role}.distal`],
      ],
    ),
  ),
};

const TOE_INDEX: Readonly<Record<string, number>> = {
  HalluxProximal: 0,
  HalluxDistal: 0,
  Toe2Proximal: 1,
  Toe2Intermediate: 1,
  Toe2Distal: 1,
  Toe3Proximal: 2,
  Toe3Intermediate: 2,
  Toe3Distal: 2,
  Toe4Proximal: 3,
  Toe4Intermediate: 3,
  Toe4Distal: 3,
  Toe5Proximal: 4,
  Toe5Intermediate: 4,
  Toe5Distal: 4,
};

function recordOf(
  bone: string,
  parent: string | null,
  region: IAutoMovieHumanSharedSkeleton.ILine["region"],
  side: "left" | "right" | null,
): IHumanJointRecord {
  const part: string = side === null ? bone : bone.slice(side.length);
  const mirror: string = side === null
    ? bone
    : `${side === "left" ? "right" : "left"}${part}`;
  return {
    bone,
    parent,
    region,
    side,
    mirror,
    part,
    toeIndex: TOE_INDEX[part] ?? null,
    segment: SEGMENTS[part] ?? null,
  };
}

/**
 * Single table of every human joint and carrier, derived from `humanBranches`.
 *
 * Consumers read side, mirror counterpart, anatomical role, parent, region,
 * toe index and segment frame here instead of parsing bone names.
 */
export const HUMAN_JOINT_TABLE: ReadonlyMap<string, IHumanJointRecord> = ((): ReadonlyMap<string, IHumanJointRecord> => {
  const table: Map<string, IHumanJointRecord> = new Map();
  humanBranches((region, side, initialParent, stations) => {
    let parent: AutoMovieHumanJointName | null = initialParent;
    for (const group of stations) {
      for (const bone of group) {
        if (!table.has(bone))
          table.set(bone, recordOf(bone, parent, region, side));
        parent = bone;
      }
    }
  });
  // Motion carriers, lid helpers and optional upper-chest joint outside the anatomical branch list.
  table.set("upperChest", recordOf("upperChest", "chest", "trunk", null));
  for (const side of ["left", "right"] as const) {
    table.set(`${side}Toes`, recordOf(`${side}Toes`, `${side}Foot`, "toe", side));
    table.set(`${side}UpperLid`, recordOf(`${side}UpperLid`, `${side}Eye`, "cranium", side));
    table.set(`${side}LowerLid`, recordOf(`${side}LowerLid`, `${side}Eye`, "cranium", side));
  }
  return table;
})();
