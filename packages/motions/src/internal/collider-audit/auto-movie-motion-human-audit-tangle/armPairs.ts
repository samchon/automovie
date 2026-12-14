import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import { reference as autoMovieMotionHumanAuditTangleModelReference } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/reference";
import { prepareMotionHumanAuditShapes } from "../prepareMotionHumanAuditShapes";
import type { IArmPair } from "./IArmPair";
import type { IArmPart } from "./IArmPart";

interface ICachedArmPairs {
  left?: readonly IArmPair[];
  right?: readonly IArmPair[];
}

const DEFAULT_ARM_PAIRS: WeakMap<
  IAutoMovieMotionHumanAuditTangleModel.IModel,
  ICachedArmPairs
> = new WeakMap();

/**
 * The (arm segment, body segment) pairs `AutoMovieMotionHumanAuditTangle.prepareArm`
 * reads, in the order it reads them: each of the arm's segments that `among`
 * names, against each segment of the rest of the body it names that is neither
 * the same part nor joined to it.
 *
 * They depend only on the model, the arm and the bones `among` names, so they
 * are filtered once for those, as Bullet filters a pair once when it enters the
 * overlapping pair cache and dispatches only the pairs kept there
 * (`btHashedOverlappingPairCache::addOverlappingPair`, bullet3 d3afe76,
 * src/BulletCollision/BroadphaseCollision/btOverlappingPairCache.h:123).
 */
export function armPairs(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  side: AutoMovieHumanSide,
  among: IAutoMovieMotionHumanAuditTangle.IAmong | undefined,
): readonly IArmPair[] {
  if (among === undefined) {
    let cached: ICachedArmPairs | undefined = DEFAULT_ARM_PAIRS.get(m);
    if (cached === undefined) {
      cached = {};
      DEFAULT_ARM_PAIRS.set(m, cached);
    }
    const existing: readonly IArmPair[] | undefined = cached[side];
    if (existing !== undefined) return existing;
    const built: readonly IArmPair[] = buildArmPairs(m, side, undefined);
    cached[side] = built;
    return built;
  }
  return buildArmPairs(m, side, among);
}

/** Build the ordered arm-versus-body pair list for one side and filter. */
function buildArmPairs(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  side: AutoMovieHumanSide,
  among: IAutoMovieMotionHumanAuditTangle.IAmong | undefined,
): readonly IArmPair[] {
  const mine: readonly boolean[] =
    side === "left" ? m.arms.left : m.arms.right;
  const arm: (IArmPart | undefined)[] = [];
  const rest: (IArmPart | undefined)[] = [];
  for (let k: number = 0; k < m.parts.length; k++) {
    const part: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[k]!;
    if (
      among !== undefined &&
      !(mine[k] ? among.segments : among.obstacles).includes(part.bone)
    )
      continue;
    (mine[k] ? arm : rest)[k] = {
      probes: part.probes,
      centre: part.centre,
      radius: part.radius,
      shapes: prepareMotionHumanAuditShapes(part.shapes),
    };
  }
  function packActiveProbes(
    probes: readonly IAutoMovieMotionHumanAuditTangleModel.IPart["probes"][number][],
    baseline: Float64Array,
  ): Float64Array {
    let active: number = 0;
    for (let k: number = 0; k < probes.length; ++k) {
      const base: number = baseline[k]!;
      if (base !== Infinity) ++active;
    }
    const packed: Float64Array = new Float64Array(active * 4);
    let idx: number = 0;
    for (let k: number = 0; k < probes.length; ++k) {
      const base: number = baseline[k]!;
      if (base === Infinity) continue;
      const probe = probes[k]!;
      packed[idx] = probe.x;
      packed[idx + 1] = probe.y;
      packed[idx + 2] = probe.z;
      packed[idx + 3] = base;
      idx += 4;
    }
    return packed;
  }
  const out: IArmPair[] = [];
  for (let i: number = 0; i < arm.length; i++) {
    const a: IArmPart | undefined = arm[i];
    if (a === undefined) continue;
    const radiusA: number = m.parts[i]!.radius;
    const relatedRow: readonly boolean[] = m.related[i]!;
    for (let j: number = 0; j < rest.length; j++) {
      const b: IArmPart | undefined = rest[j];
      if (b === undefined || relatedRow[j]!) continue;
      const reach: number = radiusA + m.parts[j]!.radius;
      const squared: number = reach * reach;
      const overBaseline: Float64Array =
        autoMovieMotionHumanAuditTangleModelReference(m, i, j);
      const underBaseline: Float64Array =
        autoMovieMotionHumanAuditTangleModelReference(m, j, i);
      out.push({
        i,
        j,
        reach,
        outsideSquared:
          squared >= 2 ** -1000 &&
          squared <= 2 ** 1000 &&
          Math.sqrt(squared) >= reach
            ? squared
            : Infinity,
        mine: a,
        theirs: b,
        overBaseline,
        underBaseline,
        overPacked: packActiveProbes(a.probes, overBaseline),
        underPacked: packActiveProbes(b.probes, underBaseline),
      });
    }
  }
  return out;
}
