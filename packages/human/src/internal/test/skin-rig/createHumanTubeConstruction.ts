import assert from "node:assert/strict";

import type { AutoMovieHumanJointName, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanCalibrationBone } from "../../../typings/IAutoMovieHumanCalibrationBone";
import { humanBranches } from "../../model/humanBranches";
import { humanCalibrationRig } from "../../model/humanCalibrationRig";
import type { IPrepareHumanSkinOptions } from "../../skin-rig/IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import { registerHumanSkinFrames } from "../../skin-rig/registerHumanSkinFrames";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";

/**
 * A small registered body: the coarse skin of {@link createHumanSkinTubeMesh}
 * over the joints below, with the skeleton, the bind and the frames that the
 * functions of the program make of them.
 *
 * @param scale Size of the person against 1.64 metres.
 * @param options What differs from the plain face of that size.
 */
export function createHumanTubeConstruction(
  scale: number = 1, options: Partial<IPrepareHumanSkinOptions> = {},
): IRegisteredHumanConstruction {
  const at = (name: string, side: "left" | "right" | null): AutoMovieVector3Tuple => {
    const [x, y, z]: AutoMovieVector3Tuple = JOINTS[side === null ? name : name.slice(side.length)]!;
    // The bind counts the lateral coordinate to the left.
    return [x * scale, y * scale, z * scale * (side === "right" ? -1 : 1)];
  };
  const bones: IAutoMovieHumanCalibrationBone[] = [];
  humanBranches((_region, side, parent, stations, end): void => {
    let previous: AutoMovieHumanJointName | null = parent;
    stations.forEach((group, i): void => {
      const next: string = stations[i + 1]?.[0] ?? end ?? `${group[0]!}End`;
      for (const bone of group) {
        bones.push({
          bone, parent: previous, position: at(bone, side), toward: at(next, side), tip: null,
        });
        previous = bone;
      }
    });
  });
  const rig: ReturnType<typeof humanCalibrationRig> = humanCalibrationRig(bones, "tube");
  if (!rig.success) assert.fail(rig.errors.map(({ reason }) => reason).join("\n"));
  const { skeleton, bind } = rig.value;
  const { frames, leftFrames } = registerHumanSkinFrames(bind, { left: [0, 1], right: [0, 1] });
  return {
    skeleton, bind, frames, leftFrames,
    mesh: createHumanSkinTubeMesh(scale),
    options: { ...createHumanSkinTubeFace(scale), ...options },
  };
}

/** Joints of the midline and of one side, and the ends of the last bones: forward, up and outward, millimetres. */
const JOINTS: Readonly<Record<string, AutoMovieVector3Tuple>> = {
  hips: [0, 900, 0],
  spine: [0, 1010, 0],
  chest: [0, 1190, 0],
  neck: [0, 1400, 0],
  atlas: [0, 1500, 0],
  head: [0, 1550, 0],
  headEnd: [0, 1640, 0],
  jaw: [10, 1528, 0],
  jawEnd: [85, 1453, 0],
  Eye: [80, 1580, 32],
  EyeEnd: [100, 1580, 32],
  Shoulder: [20, 1360, 25],
  Scapula: [0, 1340, 150],
  UpperArm: [0, 1340, 150],
  LowerArm: [0, 1100, 290],
  Hand: [120, 960, 410],
  ThumbMetacarpal: [145, 950, 405],
  ThumbProximal: [175, 935, 405],
  ThumbDistal: [195, 920, 405],
  ThumbDistalEnd: [212, 907, 405],
  IndexProximal: [185, 925, 440],
  IndexIntermediate: [210, 895, 448],
  IndexDistal: [225, 875, 450],
  IndexDistalEnd: [237, 859, 452],
  MiddleProximal: [170, 920, 452],
  MiddleIntermediate: [195, 885, 460],
  MiddleDistal: [210, 862, 462],
  MiddleDistalEnd: [222, 844, 464],
  RingProximal: [155, 912, 450],
  RingIntermediate: [172, 880, 458],
  RingDistal: [185, 855, 460],
  RingDistalEnd: [195, 836, 462],
  LittleProximal: [142, 902, 444],
  LittleIntermediate: [152, 878, 450],
  LittleDistal: [160, 860, 452],
  LittleDistalEnd: [167, 845, 454],
  UpperLeg: [0, 900, 95],
  LowerLeg: [0, 470, 110],
  Foot: [0, 75, 125],
  Subtalar: [0, 75, 125],
  Midfoot: [70, 45, 130],
  MidfootEnd: [135, 20, 148],
  HalluxProximal: [140, 20, 125],
  HalluxDistal: [170, 16, 132],
  HalluxDistalEnd: [190, 13, 137],
  Toe2Proximal: [135, 20, 148],
  Toe2Intermediate: [150, 18, 152],
  Toe2Distal: [162, 16, 155],
  Toe2DistalEnd: [172, 14, 157],
  Toe3Proximal: [130, 20, 164],
  Toe3Intermediate: [142, 17, 167],
  Toe3Distal: [152, 14, 170],
  Toe3DistalEnd: [161, 12, 173],
  Toe4Proximal: [122, 18, 177],
  Toe4Intermediate: [133, 16, 181],
  Toe4Distal: [142, 14, 184],
  Toe4DistalEnd: [150, 12, 187],
  Toe5Proximal: [112, 15, 190],
  Toe5Intermediate: [121, 13, 192],
  Toe5Distal: [128, 12, 194],
  Toe5DistalEnd: [135, 11, 196],
};
