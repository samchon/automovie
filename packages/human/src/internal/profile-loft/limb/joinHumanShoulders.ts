import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanTrunk } from "./IHumanTrunk";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { seatHumanShoulder } from "./seatHumanShoulder";
import { shoulderHumanTrunk } from "./shoulderHumanTrunk";
import { tautHumanShoulder } from "./tautHumanShoulder";

/**
 * Join the trunk and the arms in one skin over the shoulders. The trunk is read once, and the taut skin is laid once for each arm.
 *
 * @param arms The left arm, and the right one in the mirror where it differs, each with its own joints.
 * @returns The trunk as it runs out to the arms, and the rows of each arm on it. A person without an armpit keeps both as they are.
 */
export function joinHumanShoulders(
  trunk: IHumanTrunk, arms: readonly joinHumanShoulders.IArm[], body: seatHumanShoulder.IBody,
): { readonly trunk: shoulderHumanTrunk.IDrawn; readonly arms: readonly IHumanSkinSketch["rows"][] } {
  const apart = { trunk, arms: arms.map(({ rows }) => rows) };
  const wall = readHumanShoulderWall(trunk);
  if (!wall) return apart;
  const skins = arms.map(({ rows, joints, half }) => tautHumanShoulder(wall, rows, joints, body, half));
  if (!skins[0]) return apart;
  const wide = shoulderHumanTrunk(trunk, wall, skins[0]);
  return {
    trunk: wide.trunk,
    arms: arms.map(({ rows, joints, half }, i) => (skins[i] ? seatHumanShoulder(rows, skins[i], wide.columns, joints, body, half!) : rows)),
  };
}

export namespace joinHumanShoulders {
  export interface IArm {
    readonly rows: IHumanSkinSketch["rows"];
    readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
    /** Mean radius of the arm where it joins the trunk. */
    readonly half: number | undefined;
  }
}
