import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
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
  skin: Pick<IHumanBrowSkin, "restBones" | "sex">,
  surface: Pick<IHumanBrowSurface, "positions">,
  boundaries: IHumanLidBoundaries,
  side: "left" | "right",
): IHumanBrowLine | null {
  const sign: number = side === "right" ? 1 : -1;
  const eye: IAutoMovieResolvedBone | undefined = skin.restBones.find(
    (frame: IAutoMovieResolvedBone): boolean => frame.bone === `${side}Eye`,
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
  const fullness: number = measureBrowRobustness(skin, surface.positions, centre, eyeWidth);
  const stations: [number, number][] = spanHumanBrow(corners[0]!, corners[1]!, fullness);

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
 * Uses mandibular-to-palpebral-fissure ratio directly from the rest head mesh
 * (Farkas 1994: female/child <= 5.50, male >= 5.62) combined with adult
 * shoulder-to-hip ratio when body bones are present. Synthetic forehead-only
 * meshes without lower-face geometry return 0.
 */
function measureBrowRobustness(
  skin: Pick<IHumanBrowSkin, "restBones" | "sex">,
  positions: ArrayLike<number>,
  eye: IAutoMovieVector3,
  eyeWidth: number,
): number {
  if (skin.sex === "male") return 1;
  if (skin.sex === "female") return 0;
  if (eyeWidth <= 0) return 0;
  let jawHalf: number = 0;
  const lowY: number = eye.y - 0.095;
  const highY: number = eye.y - 0.065;
  const backX: number = eye.x - 0.075;
  const frontX: number = eye.x - 0.015;
  for (let i: number = 0; i < positions.length; i += 3) {
    const y: number = positions[i + 1]!;
    if (y < lowY || y > highY) continue;
    const x: number = positions[i]!;
    if (x < backX || x > frontX) continue;
    const z: number = Math.abs(positions[i + 2]!);
    if (z > jawHalf) jawHalf = z;
  }
  if (jawHalf <= 0) return 0;
  const jawScore: number = U.smoothstepBetween(5.48, 5.66, (2 * jawHalf) / eyeWidth);
  if (eye.y < 1.25) return jawScore;
  const findZ = (name: string): number | undefined =>
    skin.restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === name)?.worldPosition.z;
  const lArm: number | undefined = findZ("leftUpperArm");
  const rArm: number | undefined = findZ("rightUpperArm");
  const lLeg: number | undefined = findZ("leftUpperLeg");
  const rLeg: number | undefined = findZ("rightUpperLeg");
  if (lArm === undefined || rArm === undefined || lLeg === undefined || rLeg === undefined)
    return jawScore;
  const hipWidth: number = Math.abs(lLeg - rLeg);
  if (hipWidth <= 1e-6) return jawScore;
  const bodyScore: number = U.smoothstepBetween(1.99, 2.035, Math.abs(lArm - rArm) / hipWidth);
  return 0.65 * jawScore + 0.35 * bodyScore;
}
