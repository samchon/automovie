import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { swapSkinJointSide } from "../../skin-rig/swapSkinJointSide";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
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
  accuracyMm?: number,
): { readonly trunk: shoulderHumanTrunk.IDrawn; readonly arms: readonly IHumanSkinSketch["rows"][] } {
  const apart = { trunk, arms: arms.map(({ rows }) => rows) };
  const { axillaHeight, acromialHeight } = body;
  if (axillaHeight === undefined || acromialHeight === undefined || acromialHeight <= axillaHeight ||
    !arms.some(({ half }) => half !== undefined && half > 0)) return apart;
  const wall = readHumanShoulderWall(trunk);
  if (!wall) return apart;
  // A hand can change all the directions in which an arm is sampled.
  // The seat of the shoulder depends only on the upper bones and the tape.
  const radius = tautHumanShoulder.radius(body);
  const skins: (tautHumanShoulder.ITaut | undefined)[] = [];
  for (const { rows, joints, half } of arms) {
    const shared = radius && half && half > 0 && skins[0] &&
      BONES.every((name) => matchHumanSides(arms[0]!.joints[name], joints[name], "joint"));
    skins.push(shared ? skins[0] : tautHumanShoulder(wall, rows, joints, body, half));
  }
  if (!skins.some(Boolean)) return apart;
  const wide = shoulderHumanTrunk(trunk, wall, skins[0], arms.length > 1 ? skins[1] ?? null : undefined);
  return {
    trunk: wide.trunk,
    arms: arms.map(({ rows, joints, half, notes }, i) => {
      const skin = skins[i];
      return skin && rows.length
        ? seatHumanShoulder(rows, skin, i && wide.right ? wide.right : wide.columns, joints, body, half!, notes, accuracyMm)
        : rows;
    }),
  };
}

const BONES = ["leftShoulder", "leftUpperArm", "leftLowerArm"] as const;

export namespace joinHumanShoulders {
  /** Lay the same shoulders on an isolated trunk without fitting a forearm, a wrist or a hand. */
  export function standing(source: shoulderHumanTrunk.IDrawn, body: seatHumanShoulder.IBody): shoulderHumanTrunk.IDrawn {
    const joints = source.shoulderJoints;
    const half = tautHumanShoulder.radius(body);
    if (!joints || !half || !("over" in source.tube) || !BONES.every((name) => joints[name])) return source;
    if (body.axillaHeight === undefined || body.acromialHeight === undefined || body.acromialHeight <= body.axillaHeight)
      return source;
    // The support depends only on the clavicle and humerus. The same
    // comparison in the join handles both identical and independent arms.
    const arms: IArm[] = [{ rows: [], joints, half }];
    const other: Record<string, AutoMovieVector3Tuple> = {};
    for (const name of BONES) {
      const point = joints[swapSkinJointSide(name)];
      if (!point) return joinHumanShoulders(source as IHumanTrunk, arms, body).trunk;
      other[name] = [0 - point[0], point[1], point[2]];
    }
    arms.push({ rows: [], joints: other, half });
    return joinHumanShoulders(source as IHumanTrunk, arms, body).trunk;
  }

  export interface IArm {
    readonly rows: IHumanSkinSketch["rows"];
    readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
    /** Mean radius of the arm where it joins the trunk. */
    readonly half: number | undefined;
    /** Findings from this seat on the torso, independent of the cached arm. */
    readonly notes?: IAutoMovieConstructionDiagnostic[];
  }
}
