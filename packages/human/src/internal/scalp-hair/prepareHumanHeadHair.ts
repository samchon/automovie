import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairHem,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { styleHumanHair } from "../hair-catalogue/styleHumanHair";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { dressHumanHair } from "../hair-style/dressHumanHair";
import { levelHumanHairHem } from "../hair-style/levelHumanHairHem";
import { deriveHumanSeed } from "../skin-appearance/deriveHumanSeed";
import { HUMAN_HAIR_DENSITY } from "./HUMAN_HAIR_DENSITY";
import { HUMAN_HAIR_RADIUS } from "./HUMAN_HAIR_RADIUS";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { coverHumanHair } from "./coverHumanHair";
import { followHumanHairline } from "./followHumanHairline";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairSurface } from "./prepareHumanHairSurface";
import { prepareHumanHairline } from "./prepareHumanHairline";
import { resolveHumanHairHelix } from "./resolveHumanHairHelix";
import { settleHumanScalpHair } from "./settleHumanScalpHair";
import { shadeHumanHair } from "./shadeHumanHair";

/**
 * Grow one authored cut on a generated head, for every consumer of it.
 *
 * A named cut is a design like any other. Its follicles stand at the density of a
 * full head inside a hairline that wavers. Of them a cut takes as many as its budget
 * of vertices holds and widens their hair by as much.
 *
 * A level cut that does not fit the head is grown all the same and named: hair that
 * reaches the shoulders lies on them, and hair rooted under the level is clipped short.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param authored Authored hair. What `settleHumanScalpHair` changes in it is
 *   grown, and its caller names that.
 * @param seed The person's seed. Omitted, the one of the skin.
 * @returns The cut, or null for a shaved scalp.
 */
export function prepareHumanHeadHair(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones" | "revision">,
  authored: IAutoMovieHumanScalpHair,
  seed: number = deriveHumanSeed(skin.revision),
  prepared?: IHumanHairPreparedSurface,
): IHumanScalpHair | null {
  const { hair }: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(authored);
  if (hair.length === 0) return null;
  const findings: IHumanAppearanceFinding[] = [];
  const helix: IHumanHairHelix | null = resolveHumanHairHelix(hair.curl);
  const surface: IHumanHairPreparedSurface = prepared ?? prepareHumanHairSurface(skin);
  const centre: AutoMovieVector3Tuple = surface.centre;
  const length: number = hair.length / 1000;
  const design: IAutoMovieHumanHairDesign = roundPosteriorCrown(styleHumanHair(hair), length);
  // Authored on a square centimetre.
  const share: number = hair.density === undefined ? 1 : 1e4 * hair.density / HUMAN_HAIR_DENSITY;
  const raised: number = (hair.recession ?? 0) / 1000;
  const line: ReturnType<typeof prepareHumanHairline> = typeof hair.hairline === "string"
    ? prepareHumanHairline(skin, hair.hairline, centre[1], raised)
    : followHumanHairline(hair.hairline, centre, raised);
  const roots: IHumanHairRoots = plantHumanHairRoots(
    skin, (point: AutoMovieVector3Tuple): number => line(point) + waver(point, centre), share * HUMAN_HAIR_DENSITY, seed,
  );
  const strands: IHumanHairStrands = dressHumanHair(
    design, skin, surface, surface.shell, roots, VERTICES, length, helix, share,
    hair.fibreUm === undefined ? HUMAN_HAIR_RADIUS : hair.fibreUm / 2e6,
    surface.body,
  );
  settlePosteriorCrown(strands, design, surface, length);
  const hem: IAutoMovieHumanHairHem | null = design.hem;
  if (hem !== null) {
    const { positions }: IHumanHairRoots = roots;
    if (positions.some((value: number, i: number): boolean => i % 3 === 1 && value - centre[1] <
      levelHumanHairHem(hem, surface.height, length, positions[i - 1]! - centre[0], positions[i + 1]! - centre[2])))
      findings.push({
        path: "hair.length",
        reason: `${hair.length} mm puts the level cut above part of the hairline. The hair rooted under it is clipped short.`,
      });
    if (strands.positions.some((value: number, i: number): boolean => i % 3 === 1 && value < surface.neck))
      findings.push({
        path: "hair.length",
        reason: `${hair.length} mm puts the level cut under the shoulders. The hair lies on them.`,
      });
  }
  const shade: IHumanHairShade = shadeHumanHair(strands, centre);
  return {
    generation: skin.bodyMesh,
    guides: strands.count,
    follicles: roots.count,
    findings,
    strands,
    shade,
    create: (blend: IHumanHairBlend | null = null): IHumanHairCover =>
      coverHumanHair(strands, shade, surface, blend),
  };
}

/**
 * Ease excessive posterior-superior crown loft on free hanging cuts so hair drapes
 * smoothly around the occiput instead of projecting into a squared back-top corner.
 */
function roundPosteriorCrown(design: IAutoMovieHumanHairDesign, length: number): IAutoMovieHumanHairDesign {
  if (length < 0.1) return design;
  let changed: boolean = false;
  const locks: IAutoMovieHumanHairLock[] = design.locks.map((lock: IAutoMovieHumanHairLock): IAutoMovieHumanHairLock => {
    if (lock.tie !== null || lock.rope !== null || lock.hold >= 0.5 || lock.length * length < 0.1) return lock;
    const rootBack: number = U.smoothstepBetween(115, 145, Math.abs(lock.root.bearing));
    const rootHigh: number = U.smoothstepBetween(20, 45, lock.root.elevation);
    const rootWeight: number = rootBack * rootHigh;
    const path: IAutoMovieHumanHairLock["path"] = lock.path.map((point) => {
      const back: number = U.smoothstepBetween(115, 145, Math.abs(point.bearing));
      const dome: number = U.smoothstepBetween(5, 25, point.elevation) * (1 - U.smoothstepBetween(65, 85, point.elevation));
      const weight: number = back * dome;
      if (weight <= 0) return point;
      changed = true;
      return { ...point, off: point.off * (1 - 0.55 * weight) };
    });
    if (rootWeight <= 0 && path === lock.path) return lock;
    changed = true;
    return { ...lock, rise: lock.rise * (1 - 0.45 * rootWeight), path };
  });
  return changed ? { ...design, locks } : design;
}

/**
 * Gently settle excess radial standoff across the parieto-occipital back-top corner on
 * free hanging cuts so gravity rounds the posterior crown smoothly over the skull.
 */
function settlePosteriorCrown(
  strands: IHumanHairStrands,
  design: IAutoMovieHumanHairDesign,
  surface: IHumanHairPreparedSurface,
  length: number,
): void {
  if (length < 0.12) return;
  if (!design.locks.every((lock: IAutoMovieHumanHairLock): boolean =>
    lock.tie === null && lock.rope === null && lock.hold < 0.5)) return;
  const { count, points, positions }: IHumanHairStrands = strands;
  const [cx, cy, cz]: AutoMovieVector3Tuple = surface.centre;
  const target: number = 0.011 * surface.height / 0.117;
  for (let i: number = 0; i < count; ++i) {
    const base: number = 3 * points * i;
    for (let k: number = 1; k < points; ++k) {
      const at: number = base + 3 * k;
      const rx: number = positions[at]! - cx;
      const ry: number = positions[at + 1]! - cy;
      if (rx >= 0 || ry <= 0) continue;
      const rz: number = positions[at + 2]! - cz;
      const horiz: number = AutoMovieGeometryMath.hypot(rx, rz);
      if (horiz < 1e-6) continue;
      const back: number = U.smoothstepBetween(0.25, 0.78, -rx / horiz);
      if (back <= 0) continue;
      const polar: number = AutoMovieGeometryMath.atan2(horiz, ry);
      const corner: number = U.smoothstepBetween(0.32, 0.68, polar) * (1 - U.smoothstepBetween(1.02, 1.38, polar));
      const weight: number = back * corner;
      if (weight <= 0) continue;
      const radius: number = AutoMovieGeometryMath.hypot(rx, ry, rz);
      const skin: number = surface.shell.radius(rx, ry, rz);
      const excess: number = radius - skin - target;
      if (excess <= 0) continue;
      const scale: number = (skin + target + excess * (1 - 0.68 * weight)) / radius;
      positions[at] = cx + rx * scale;
      positions[at + 1] = cy + ry * scale;
      positions[at + 2] = cz + rz * scale;
    }
  }
}

/**
 * Waver of the hairline, metres: two crossed sines of 1.15 and 0.62 mm over the
 * forehead's width.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the waver of its
 *   hairline
 */
function waver(point: AutoMovieVector3Tuple, centre: AutoMovieVector3Tuple): number {
  const x: number = 1000 * (point[2] - centre[2]);
  const y: number = 1000 * (point[1] - centre[1]);
  const z: number = 1000 * (point[0] - centre[0]);
  return 0.00115 * AutoMovieGeometryMath.sin(0.14 * x + 0.09 * z) +
    0.00062 * AutoMovieGeometryMath.sin(0.52 * y - 0.46 * z);
}

/**
 * Vertices of one cut.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the most that it admits, 20,000
 *   hairs of 24 points
 */
const VERTICES: number = 2 * 24 * 20_000;
