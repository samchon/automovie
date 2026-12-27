import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { resolveHumanHeadCharts } from "../hair-surface/resolveHumanHeadCharts";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanJointRecord } from "../model/IHumanJointRecord";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { spanHumanBrow } from "./spanHumanBrow";

/**
 * Place the brow over one eye from its corners and craniofacial proportions.
 *
 * A generated head has no brow landmarks of its own, so `spanHumanBrow` places the
 * five stations from the eye corners, modulated continuously by the person's
 * craniofacial and skeletal robustness (mandibular-to-fissure ratio and adult
 * shoulder-to-hip ratio, or an explicit `sex` when provided).
 *
 * @param skin Skin whose eye frames and proportions are read.
 * @param surface Rest skin.
 * @param boundaries Lid margins of that skin.
 * @param side The wearer's side.
 * @returns The line, or null without the eye's frame or corners. The source
 *   refuses a brow that does not stand over the eye. Here it is marked.
 */
export function fitHumanBrowLine(
  skin: Pick<IHumanBrowSkin, "restBones" | "sex" | "owners" | "coordinates">,
  surface: Pick<IHumanBrowSurface, "positions">,
  boundaries: IHumanLidBoundaries,
  side: "left" | "right",
): IHumanBrowLine | null {
  const sign: number = side === "right" ? 1 : -1;
  const eye: IAutoMovieResolvedBone | undefined = findJoint(
    skin.restBones,
    "Eye",
    side,
  );
  const paths: [number[], number[]] | undefined = boundaries.margins.get(sign);
  if (eye === undefined || paths === undefined) return null;
  const centre: IAutoMovieVector3 = eye.worldPosition;
  const margin: [number, number][] = paths.flat().map(
    (vertex: number): [number, number] => [
      sign * surface.positions[3 * vertex + 2]!,
      surface.positions[3 * vertex + 1]!,
    ],
  );
  function corner(direction: 1 | -1): [number, number] {
    return margin.reduce(
      (best: [number, number], point: [number, number]): [number, number] =>
        direction * point[0] > direction * best[0] ? point : best,
    );
  }
  const corners: [number, number][] = [corner(-1), corner(1)];
  if (corners[0]![0] <= 0 || corners[0]![0] >= corners[1]![0]) return null;

  const eyeWidth: number = corners[1]![0] - corners[0]![0];
  const fullness: number = measureBrowRobustness(
    skin,
    surface.positions,
    centre,
    eyeWidth,
  );
  const stations: [number, number][] = spanHumanBrow(
    corners[0]!,
    corners[1]!,
    fullness,
  );

  const span: number = stations.at(-1)![0] - stations[0]![0];
  const middle: number = stations.reduce(
    (sum: number, station: [number, number]): number => sum + station[0] / stations.length,
    0,
  );
  const lowest: number = Math.min(
    ...stations.map((station: [number, number]): number => station[1]),
  );
  const strays: boolean =
    Math.abs(middle - sign * centre.z) > 0.35 * span ||
    lowest < centre.y + 0.085 * span;
  return { stations, front: centre.x, strays, fullness };
}

/**
 * Continuous craniofacial robustness in `[0, 1]` (0 gracile/female, 1 robust/male).
 *
 * Measures mandibular-to-palpebral-fissure width inside an `eyeWidth`-proportional
 * lower-face box (Farkas 1994), combined with shoulder-to-hip ratio weighted smoothly
 * by dimensionless trunk-to-fissure somatic maturity so children stay gracile at any
 * stature. When an explicit `sex` is supplied, it blends gently with the person's
 * structural proportions (or sets the baseline on synthetic forehead-only meshes).
 */
function measureBrowRobustness(
  skin: Pick<IHumanBrowSkin, "restBones" | "sex" | "owners" | "coordinates">,
  positions: ArrayLike<number>,
  eye: IAutoMovieVector3,
  eyeWidth: number,
): number {
  const sexPrior: number | undefined =
    skin.sex === "male" ? 1 : skin.sex === "female" ? 0 : undefined;
  if (eyeWidth <= 0) return sexPrior ?? 0;
  const charts = resolveHumanHeadCharts(skin.owners);
  let jawHalf: number = 0;
  const lowY: number = eye.y - 3.1 * eyeWidth;
  const highY: number = eye.y - 2.1 * eyeWidth;
  const backX: number = eye.x - 2.5 * eyeWidth;
  const frontX: number = eye.x - 0.5 * eyeWidth;
  for (let i: number = 0; i < positions.length; i += 3) {
    const y: number = positions[i + 1]!;
    if (y < lowY || y > highY) continue;
    const x: number = positions[i]!;
    if (x < backX || x > frontX) continue;
    if (!charts.has(skin.coordinates[i]!)) continue;
    const z: number = Math.abs(positions[i + 2]!);
    if (z > jawHalf) jawHalf = z;
  }
  if (jawHalf <= 0) return sexPrior ?? 0;
  const jawScore: number = U.smoothstepBetween(
    5.45,
    6.1,
    (2 * jawHalf) / eyeWidth,
  );
  const lArm: IAutoMovieResolvedBone | undefined = findJoint(
    skin.restBones,
    "UpperArm",
    "left",
  );
  const rArm: IAutoMovieResolvedBone | undefined = findJoint(
    skin.restBones,
    "UpperArm",
    "right",
  );
  const lLeg: IAutoMovieResolvedBone | undefined = findJoint(
    skin.restBones,
    "UpperLeg",
    "left",
  );
  const rLeg: IAutoMovieResolvedBone | undefined = findJoint(
    skin.restBones,
    "UpperLeg",
    "right",
  );
  let structural: number = jawScore;
  if (
    lArm !== undefined &&
    rArm !== undefined &&
    lLeg !== undefined &&
    rLeg !== undefined
  ) {
    const hipWidth: number = Math.abs(
      lLeg.worldPosition.z - rLeg.worldPosition.z,
    );
    if (hipWidth > 1e-6) {
      const shoulderWidth: number = Math.abs(
        lArm.worldPosition.z - rArm.worldPosition.z,
      );
      const hipY: number = (lLeg.worldPosition.y + rLeg.worldPosition.y) / 2;
      const maturity: number = U.smoothstepBetween(
        20,
        27,
        (eye.y - hipY) / eyeWidth,
      );
      const bodyScore: number = U.smoothstepBetween(
        1.88,
        2.12,
        shoulderWidth / hipWidth,
      );
      const bodyWeight: number = 0.45 * maturity;
      structural = (1 - bodyWeight) * jawScore + bodyWeight * bodyScore;
    }
  }
  return sexPrior === undefined
    ? structural
    : 0.75 * sexPrior + 0.25 * structural;
}

/** Find a sided joint through `HUMAN_JOINT_TABLE` without parsing bone names. */
function findJoint(
  restBones: readonly IAutoMovieResolvedBone[],
  part: string,
  side: "left" | "right",
): IAutoMovieResolvedBone | undefined {
  return restBones.find((frame: IAutoMovieResolvedBone): boolean => {
    const record: IHumanJointRecord | undefined = HUMAN_JOINT_TABLE.get(
      frame.bone,
    );
    return record !== undefined && record.part === part && record.side === side;
  });
}
