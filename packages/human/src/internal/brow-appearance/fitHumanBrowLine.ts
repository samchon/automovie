import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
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
 * @param rows Optional index of chart offsets and heights shared by the two
 *   eyes on this immutable skin.
 * @returns The line, or null without the eye's frame or corners. The source
 *   refuses a brow that does not stand over the eye. Here it is marked.
 */
export function fitHumanBrowLine(
  skin: Pick<IHumanBrowSkin, "restBones" | "sex" | "owners" | "coordinates">,
  surface: Pick<IHumanBrowSurface, "positions">,
  boundaries: IHumanLidBoundaries,
  side: "left" | "right",
  rows?: { head?: number[] },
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
  // Strict comparisons retain the first point of either tied extreme.
  let inner = Infinity;
  let outer = -Infinity;
  let innerY = 0;
  let outerY = 0;
  for (const path of paths)
    for (const vertex of path) {
      const sideway = sign * surface.positions[3 * vertex + 2]!;
      if (sideway >= inner && sideway <= outer) continue;
      const y = surface.positions[3 * vertex + 1]!;
      if (sideway < inner) {
        inner = sideway;
        innerY = y;
      }
      if (sideway > outer) {
        outer = sideway;
        outerY = y;
      }
    }
  if (inner <= 0 || inner >= outer) return null;

  const eyeWidth: number = outer - inner;
  const fullness: number = measureBrowRobustness(
    skin,
    surface.positions,
    centre,
    eyeWidth,
    rows,
  );
  const stations: [number, number][] = spanHumanBrow(
    [inner, innerY],
    [outer, outerY],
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
  rows?: { head?: number[] },
): number {
  const sexPrior: number | undefined =
    skin.sex === "male" ? 1 : skin.sex === "female" ? 0 : undefined;
  if (eyeWidth <= 0) return sexPrior ?? 0;
  let jawHalf: number = 0;
  const lowY: number = eye.y - 3.1 * eyeWidth;
  const highY: number = eye.y - 2.1 * eyeWidth;
  const backX: number = eye.x - 2.5 * eyeWidth;
  const frontX: number = eye.x - 0.5 * eyeWidth;
  function visit(i: number, y: number): void {
    if (y < lowY || y > highY) return;
    const x = positions[i]!;
    if (x < backX || x > frontX) return;
    const z = Math.abs(positions[i + 2]!);
    if (z > jawHalf) jawHalf = z;
  }
  if (rows?.head) {
    const data = rows.head;
    for (let k = 0; k < data.length; k += 2) visit(data[k]!, data[k + 1]!);
  } else {
    // The trunk shares its chart with the neck. Record its heights once,
    // without assuming that the two eyes see the same mandibular band.
    const charts = resolveHumanHeadCharts(skin.owners);
    const data: number[] | undefined = rows && [];
    for (let i = 0; i < positions.length; i += 3) {
      if (!charts.has(skin.coordinates[i]!)) continue;
      const y = positions[i + 1]!;
      data?.push(i, y);
      visit(i, y);
    }
    if (rows && data) rows.head = data;
  }
  if (jawHalf <= 0) return sexPrior ?? 0;
  const jawScore: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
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
      const maturity: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
        20,
        27,
        (eye.y - hipY) / eyeWidth,
      );
      const bodyScore: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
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
