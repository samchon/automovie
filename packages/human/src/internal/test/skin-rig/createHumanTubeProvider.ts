import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { AutoMovieHumanParametricShape } from "../../../skeleton/body/AutoMovieHumanParametricShape";
import { humanSegmentFrameChain } from "../../kinematics/segment-frame/humanSegmentFrameChain";
import type { IHumanNativeModeACalibration } from "../../parametric-shape/IHumanNativeModeACalibration";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";

/** Synthetic calibration site table aligned to our synthetic conic families. */
const SYNTHETIC_CALIBRATION: Required<IHumanNativeModeACalibration> = {
  wall: [
    ["hipSkin", 100],
    ["omphalionWall", 260],
    ["underbustWall", 420],
    ["bustWall", 480],
    ["neckSkin", 680],
    ["headSkin", 800],
  ],
  arm: [
    ["upperArm", 140],
    ["elbow", 280],
    ["forearm", 360],
    ["wrist", 480],
  ],
  armEndMm: 480,
  armRootRails: [10, 12, 10, 12],
  leg: [
    ["knee", 390],
    ["calf", 520],
    ["ankle", 730],
  ],
  legRootRailMm: 10,
  extremities: {
    hand: 540,
    foot: 840,
  },
  footAxes: [
    [1, 0, 0],
    [0, 0, 1],
  ],
};

/**
 * A straight calibrated trunk with a measured arm and a standing foot.
 * The two test trunks have distinct distances from their base to the pelvis.
 * Their crown and root determine a uniform material station map.
 */
export function createHumanTubeProvider(
  zero: Parameters<AutoMovieHumanParametricShape.INativeShapeProvider["extractSkeleton"]>[0],
  belowPelvis: number,
): AutoMovieHumanParametricShape.INativeShapeProvider {
  const frames = createHumanSkinTubeFrames();
  const head = frames.get("head")!;
  frames.set("ear", { ...head, origin: [0, head.origin[1], 70] });
  const parents: Record<string, string | null> = {
    pelvis: null, thorax: "pelvis", head: "thorax", eye: "head", ear: "head",
    humerus: "thorax", forearm: "humerus", hand: "forearm",
    femur: "pelvis", tibia: "femur", foot: "tibia",
  };
  function parentOf(name: string): string | null {
    if (name in parents) return parents[name]!;
    const [digit, segment] = name.split(".");
    if (segment === "middle") return digit + ".proximal";
    if (segment === "distal") return digit + (frames.has(digit + ".middle") ? ".middle" : ".proximal");
    if (name === "thumb.proximal") return "thumb.metacarpal";
    return digit!.endsWith("toe") ? "foot" : "hand";
  }
  const chain: IAutoMovieHumanSegmentJoint[] = humanSegmentFrameChain(
    [...frames].map(([name, frame]) => ({ name, frame, parent: parentOf(name) })),
  );
  const length = zero.lengths.pelvisToThorax + zero.lengths.thoraxToHead +
    zero.lengths.headHeight + belowPelvis;
  return {
    calibration: SYNTHETIC_CALIBRATION,
    extractSkeleton: AutoMovieHumanParametricShape.prepareBind({
      chain,
      points: {
        axisCrown: { frame: "head", local: [0, 150, 0] },
        footEnd: { frame: "foot", local: [200, -75, 0] },
        indexEnd: { frame: "index.distal", local: [15, -12, 2] },
      },
      directions: { "leg.fan.up": { frame: "foot", local: [0, 1, 0] } },
      fingers: ["index"],
      toes: ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"],
      elbowTurnLocal: [0, 0, 0],
      referenceAnkleHeightMm: frames.get("foot")!.origin[1],
    }),
    reposeFamily(): never {
      throw new Error("The fixture must rebuild each requested family from its landmarks");
    },
    trunkMap(
      next: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
      crown: AutoMovieVector3Tuple,
    ): AutoMovieHumanPathRuns.IMap {
      const ratio = (crown[1] - next.get("pelvis")!.origin[1] + belowPelvis) / length;
      return Object.assign((s: number): number => ratio * s, {
        jet: (s: number): [number, number, number] => [ratio * s, ratio, 0],
      });
    },
    trunkPreimage: (map, distance) => distance / map(1),
  };
}
