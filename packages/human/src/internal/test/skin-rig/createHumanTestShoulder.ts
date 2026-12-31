import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { IHumanTrunk } from "../../profile-loft/limb/IHumanTrunk";

type Point = AutoMovieVector3Tuple;

/**
 * A round arm of 45 mm that hangs beside an upright trunk, 100 mm broad and 45 mm deep to each side, with the armpit 60 mm under the joint of
 * the shoulder and the acromion 30 mm over it. Between the two the bare skins leave a groove, which a level cut shows at its deepest.
 */
export function createHumanTestShoulder(factor: number = 1): IHumanTestShoulder {
  let reads: number = 0;
  const heightOf = (place: number): number => 40 + 70 * (place - 2);
  const frame = (place: number) => ({ origin: [0, heightOf(place), 0], side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0] });
  const at = (place: number, turn: number): Point => {
    ++reads;
    const angle: number = turn * Math.PI / 180;
    return [100 * AutoMovieGeometryMath.cos(angle), heightOf(place), 45 * AutoMovieGeometryMath.sin(angle)];
  };
  return {
    // The join of the shoulders reads nothing else of a trunk.
    trunk: {
      tube: { at, frame, over: () => 0 },
      form: { stations: [{ section: "chest", place: 2 }, { level: "sideNeck", place: 4 }] },
    } as unknown as IHumanTrunk,
    joints: { leftShoulder: [0, 120, 0], leftUpperArm: [120, 120, 0], leftLowerArm: [120, -180, 0] },
    body: { axillaHeight: 60, acromialHeight: 150 },
    half: 45,
    rows: Array.from({ length: 28 * factor + 1 }, (_, i) => Array.from({ length: 48 * factor }, (__, k): Point => {
      const angle: number = k * Math.PI / (24 * factor);
      return [120 - 45 * AutoMovieGeometryMath.cos(angle), 160 - 5 * i / factor, 45 * AutoMovieGeometryMath.sin(angle)];
    })),
    reads: () => reads,
  };
}

interface IHumanTestShoulder {
  readonly trunk: IHumanTrunk;
  readonly joints: Readonly<Record<string, Point>>;
  readonly body: { readonly axillaHeight: number; readonly acromialHeight: number };
  readonly half: number;
  readonly rows: IHumanSkinSketch["rows"];
  /** How often a point of the trunk has been read. */
  reads(): number;
}
