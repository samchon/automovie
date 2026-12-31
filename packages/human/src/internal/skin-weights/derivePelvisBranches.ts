import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

type IBar = readonly [IAutoMovieVector3, IAutoMovieVector3];

/**
 * Derive anatomical pelvic iliac-wing and pubic-arch heat branches for `hips`
 * when the skeleton carries a bilateral human pelvis (`hips`, `spine`,
 * `leftUpperLeg`, `rightUpperLeg`).
 *
 * Without pelvic wings, the `hips -> UpperLeg` bars stop at the acetabular
 * joints (`y = hips.y`) while `hips -> spine` runs up the midline (`z = 0`),
 * leaving the lateral and anterior iliac fossa closer to `UpperLeg` than to
 * `hips`. Femur heat then diffuses up into the lower anterior abdomen below
 * the iliac crest, pulling the seated belly inward and creating a sharp shelf
 * against the pelvic hold ring.
 *
 * Every landmark is projected in the skeleton's own pelvis frame and clamped
 * strictly inside the skin along its ray from `hips` so no branch leaves the
 * body on any build.
 *
 * @reference H. Gray, Anatomy of the Human Body (1918), II.6a The Hip Bone:
 *   iliac blade rising from the acetabulum to ASIS/PSIS above the inguinal
 *   line, bridged anteriorly by the pubic arch.
 */
export function derivePelvisBranches(
  rest: readonly IAutoMovieResolvedBone[],
  depth: (from: IAutoMovieVector3, direction: IAutoMovieVector3) => number | null,
): ReadonlyMap<string, readonly IBar[]> {
  const byBone: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((one): [string, IAutoMovieResolvedBone] => [one.bone, one]),
  );
  const hips: IAutoMovieVector3 | undefined = byBone.get("hips")?.worldPosition;
  const spine: IAutoMovieVector3 | undefined = byBone.get("spine")?.worldPosition;
  const leftLeg: IAutoMovieVector3 | undefined = byBone.get("leftUpperLeg")?.worldPosition;
  const rightLeg: IAutoMovieVector3 | undefined = byBone.get("rightUpperLeg")?.worldPosition;
  if (!hips || !spine || !leftLeg || !rightLeg) return new Map();

  const riseVec: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(spine, hips);
  const rise: number = AutoMovieGeometryVector3.length(riseVec);
  const spanVec: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(rightLeg, leftLeg);
  const span: number = AutoMovieGeometryVector3.length(spanVec);
  if (rise <= 1e-4 || span <= 1e-4) return new Map();

  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(riseVec, 1 / rise);
  const rightRaw: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(spanVec, up, -AutoMovieGeometryVector3.dot(spanVec, up));
  const rightLen: number = AutoMovieGeometryVector3.length(rightRaw);
  if (rightLen <= 1e-4) return new Map();
  const right: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(rightRaw, 1 / rightLen);
  // +Y up crossed with +Z right is +X forward.
  const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(up, right));
  const halfHip: number = span / 2;

  const clampFromHips = (target: IAutoMovieVector3, maxShare: number): IAutoMovieVector3 | null => {
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(target, hips);
    const dist: number = AutoMovieGeometryVector3.length(way);
    if (dist <= 1e-6) return null;
    const dir: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(way, 1 / dist);
    const hit: number | null = depth(hips, dir);
    if (hit !== null && hit <= 0) return null;
    const safe: number = hit === null ? dist : Math.min(dist, maxShare * hit);
    return safe <= 1e-5 ? null : AutoMovieGeometryVector3.addScaled(hips, dir, safe);
  };

  const place = (f: number, u: number, r: number): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.addScaled(hips, front, f), AutoMovieGeometryVector3.scale(up, u)),
      AutoMovieGeometryVector3.scale(right, r),
    );

  // Derived anatomical landmarks inside the pelvic basin:
  // - pubic symphysis just anterior-superior to the hip axis,
  // - bilateral ASIS (anterior-superior iliac spine) and PSIS (posterior-superior iliac spine).
  const symph: IAutoMovieVector3 | null = clampFromHips(
    place(PUBIC_FRONT * halfHip, PUBIC_RISE * rise, 0),
    PUBIC_MAX_DEPTH,
  );
  const struts: IBar[] = [];
  for (const sign of [-1, 1] as const) {
    const asis: IAutoMovieVector3 | null = clampFromHips(
      place(ASIS_FRONT * halfHip, ASIS_RISE * rise, sign * ASIS_LATERAL * halfHip),
      WING_MAX_DEPTH,
    );
    const psis: IAutoMovieVector3 | null = clampFromHips(
      place(-PSIS_BACK * halfHip, PSIS_RISE * rise, sign * PSIS_LATERAL * halfHip),
      WING_MAX_DEPTH,
    );
    if (asis) struts.push([hips, asis]);
    if (psis) struts.push([hips, psis]);
    if (symph && asis) struts.push([symph, asis]);
  }
  return struts.length > 0 ? new Map([["hips", struts]]) : new Map();
}

/** Anterior reach of the ASIS landmark as a share of half inter-hip breadth. */
const ASIS_FRONT: number = 0.55;

/** Superior rise of the ASIS landmark as a share of hips-to-spine height. */
const ASIS_RISE: number = 0.72;

/** Lateral reach of the ASIS landmark as a share of half inter-hip breadth. */
const ASIS_LATERAL: number = 1.15;

/** Posterior reach of the PSIS landmark as a share of half inter-hip breadth. */
const PSIS_BACK: number = 0.35;

/** Superior rise of the PSIS landmark as a share of hips-to-spine height. */
const PSIS_RISE: number = 0.65;

/** Lateral reach of the PSIS landmark as a share of half inter-hip breadth. */
const PSIS_LATERAL: number = 0.95;

/** Anterior reach of the pubic symphysis anchor as a share of half inter-hip breadth. */
const PUBIC_FRONT: number = 0.65;

/** Superior rise of the pubic symphysis anchor as a share of hips-to-spine height. */
const PUBIC_RISE: number = 0.12;

/** Maximum ray-depth share from `hips` for iliac wing endpoints. */
const WING_MAX_DEPTH: number = 0.70;

/** Maximum ray-depth share from `hips` for the pubic symphysis anchor. */
const PUBIC_MAX_DEPTH: number = 0.65;
