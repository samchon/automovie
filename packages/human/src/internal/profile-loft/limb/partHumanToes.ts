import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Minimum number of sampling cells across the physical toe gap so facing skins do not bridge.
 * Skins facing each other join across up to two cells, so resolving the gap requires at least three cells.
 */
const MIN_GAP_CELLS: number = 3;
/** ESTIMATE in mm at the reference adult foot. Preserve the original 2.1 mm clearance at any drawing resolution. */
const PHYSICAL_GAP: number = 2.1;
/** Physical smoothing distance across the web transition at reference adult foot scale, in millimetres, so no edge shows. */
const PHYSICAL_SOFT: number = 0.5;
/**
 * Places between which the web ends, half way between the places that a point has
 * on both toes. So both skins give way at once, though one toe starts farther
 * forward than the other. The gap opens most quickly in the middle
 * and meets both the web and the free skin with zero slope. ESTIMATE: the floor lies short of the middle joint of
 * the toes, read on one woman.
 */
const WEB = { from: 1.55, to: 2.2 } as const;

interface IPartHumanToesOptions {
  /** World height of the supporting plane for toes already stood on the ground, in millimetres. */
  readonly ground?: number;
  /** Intended physical gap between adjacent toes before the web (and overlap inside it), in millimetres. */
  readonly gap?: number;
  /** Physical smoothing distance across the web transition, in millimetres. */
  readonly soft?: number;
  /** Anatomical foot scale relative to the adult reference foot (default 1), applied when `gap` or `soft` is omitted. */
  readonly scale?: number;
  /** Sampling cell size in millimetres; checked against `gap / 3` without altering physical toe coordinates. */
  readonly detail?: number;
  /** Diagnostic callback invoked when `detail` exceeds `gap / 3` and cannot resolve the physical toe gap. */
  readonly report?: (note: IAutoMovieConstructionDiagnostic) => void;
}

/**
 * Join the toes by their webs and keep them apart before these. Two toes meet on a
 * plane across the way from one bone to the other. Behind the end of the web each
 * skin comes out to that plane, however far apart the toes lie. Before it, toes that
 * touch flatten each other: each gives way by half of what the gap lacks. The bones
 * stay where they are.
 *
 * At its root a toe reaches over the bone of the next one. So the skin moves along
 * the line between both bones. The way out of the other bone turns round beyond that
 * bone and would drive the skin farther in.
 *
 * Physical gap and softness are independent of the mesh sampling cell size (`detail`).
 * When a caller supplies `detail > gap / 3`, the physical gap is preserved and `report`
 * records that the grid is too coarse to guarantee separation without local refinement.
 *
 * @param toes Toes of one foot in their order.
 * @param options Physical gap/softness/scale specification and optional sampling cell check.
 */
export function partHumanToes(
  toes: readonly IHumanLimbTube[],
  options: IPartHumanToesOptions = {},
): IHumanLimbTube[] {
  const scale: number = options.scale ?? 1;
  const gap: number = options.gap ?? PHYSICAL_GAP * scale;
  const soft: number = options.soft ?? PHYSICAL_SOFT * scale;
  const maxDetail: number = options.gap === undefined
    ? (PHYSICAL_GAP / MIN_GAP_CELLS) * scale
    : gap / MIN_GAP_CELLS;
  if (options.detail !== undefined && options.detail > maxDetail)
    options.report?.({
      node: "toes",
      contract: "toe gap is resolved by the sampling grid",
      detail: `The requested toe cell size of ${options.detail.toFixed(4)} mm exceeds the ${maxDetail.toFixed(4)} mm needed to resolve the ${gap.toFixed(4)} mm physical toe gap.`,
    });
  return toes.map((toe, i) => {
    const beside: readonly IHumanLimbTube[] = [toes[i - 1], toes[i + 1]].filter((
      other,
    ) => other !== undefined);
    if (beside.length === 0) return toe;
    const supports: number[] = [...(toe.supports ?? [])];
    for (const other of beside) {
      for (const target of [WEB.from, (WEB.from + WEB.to) / 2, WEB.to]) {
        const place = webStation(toe, other, target);
        if (place !== undefined) supports.push(place);
      }
    }
    // The grounded origin belongs to a whole row. The other toe's
    // station and both contact distances still depend on each ray.
    let station: number | undefined;
    let origin: AutoMovieVector3Tuple;
    const gaps: ((place: number) => number)[] = [];
    const adjacent: AutoMovieVector3Tuple = [0, 0, 0];
    const difference: AutoMovieVector3Tuple = [0, 0, 0];
    return { ...toe, supports, at: (place, direction) => {
      const point: AutoMovieVector3Tuple = toe.at(place, direction);
      let x = point[0];
      let y = point[1];
      let z = point[2];
      let changed = false;
      let rx: number | undefined;
      let ry = 0;
      let rz = 0;
      for (let j = 0; j < beside.length; ++j) {
        const other = beside[j]!;
        const level: number | null = other.placeOf(point);
        if (level === null) continue;
        if (!Object.is(station, place)) {
          station = place;
          origin = toe.frame(place).origin;
          gaps.length = 0;
        }
        const bone = origin;
        // A foreign over() may retain its input. Lend the neighbouring
        // origin only to a fitted reader, never to such a wrapper.
        const reader = other.over.borrow;
        let next: AutoMovieVector3Tuple;
        if (toe.over.borrow && reader && reader.frame === other.frame && reader.placeOf === other.placeOf) {
          reader.origin(level, adjacent);
          next = adjacent;
        } else next = other.frame(level).origin;
        difference[0] = next[0] - bone[0];
        difference[1] = next[1] - bone[1];
        difference[2] = next[2] - bone[2];
        const across: AutoMovieVector3Tuple | null = V.unit(difference);
        if (!across) continue;
        const apart: number = V.dot(across, difference);
        // Each toe reaches as far towards the other bone as that bone does not stand out of it.
        const own = apart - toe.over(next, place);
        if (rx === undefined) {
          rx = point[0] - bone[0];
          ry = point[1] - bone[1];
          rz = point[2] - bone[2];
        }
        const out = across[0] * rx + across[1] * ry + across[2] * rz;
        const share = U.smoothstepBetween(WEB.from, WEB.to, (place + level) / 2);
        // At a closed web no separation is applied, and a ray outside
        // the lift's support cannot be moved by its neighbour.
        const offset = (own - out) / (ROUND * own);
        const sq = offset * offset;
        if (share === 0 && !(sq < 38)) continue;
        const gapAt = other.over.from && (gaps[j] ??= other.over.from(bone));
        const its = apart - (gapAt ? gapAt(level) : other.over(bone, level));
        const back: number = share === 0 ? 0 : share * soften(out - (own - its + apart - gap) / 2, soft);
        let web: number = 0;
        if (share < 1) {
          const lift = (1 - share) * soften(apart - own - its + gap, soft) / 2;
          if (lift !== 0 && sq < 38) web = lift * AutoMovieGeometryMath.exp(-sq);
        }
        if (web !== back) {
          // Each contact reads the original point. Accumulate the
          // displacements in neighbour order and emit one point.
          const displacement = web - back;
          const rise = across[1] * displacement;
          let vertical = rise;
          let lateral = displacement;
          if (options.ground !== undefined && rise !== 0) {
            // A taller neighbour tilts the parting plane. Preserve
            // the ground contact and its tangent while meeting the
            // same separation along the plane normal. A smoothstep
            // has slope at most 1.5, so two neighbours together can
            // take at most the available height over three rises.
            const height = point[1] - options.ground;
            const span = 3 * Math.abs(rise) + soft;
            if (height < span) {
              vertical = rise * U.smoothstepBetween(0, span, height);
              const horizontal = across[0] * across[0] + across[2] * across[2];
              // When the two bones lie almost vertically above one
              // another the ground and the parting plane are nearly
              // parallel. Bound the lateral response by a full shift.
              lateral += (rise - vertical) * across[1] / Math.max(horizontal, across[1] * across[1]);
            }
          }
          x += across[0] * lateral;
          y += vertical;
          z += across[2] * lateral;
          changed = true;
        }
      }
      return changed ? [x, y, z] : point;
    } };
  });
}

/**
 * Locate a change of the web law on the facing generator. The two
 * toes do not generally reach the same physical section at the same
 * bone station. At the desired mean the other station is 2t - s.
 * Use the grounded inverse, including the shear of the other toe.
 */
function webStation(toe: IHumanLimbTube, other: IHumanLimbTube, target: number): number | undefined {
  const low = Math.max(toe.reach.from, 2 * target - other.reach.to);
  const high = Math.min(toe.reach.to, 2 * target - other.reach.from);
  if (!(low < high)) return undefined;
  const gap = (place: number): number => {
    const level = Math.max(other.reach.from, Math.min(other.reach.to, 2 * target - place));
    const { origin, along } = other.frame(level);
    const point = toe.at(place, toe.bearing(origin, place).direction);
    const projection = other.placeOf(point);
    // Beyond a tip use its axial half space to bracket the search.
    // Only an actual inverse can establish a section inside the web.
    if (projection === null) return V.dot(V.sub(point, origin), along);
    return Math.sign(projection - level) * V.distance(other.frame(projection).origin, origin);
  };
  const tolerance: number = 1000 * HUMAN_SKIN_ACCURACY;
  const root = AutoMovieGeometryIllinois.root(gap, low, high, tolerance, 24);
  if (root === null || root <= low || root >= high) return undefined;
  const level = 2 * target - root;
  const { origin } = other.frame(level);
  const actual = other.placeOf(toe.at(root, toe.bearing(origin, root).direction));
  return actual !== null && V.distance(other.frame(actual).origin, origin) <= tolerance ? root : undefined;
}

/** The web runs out round a toe over this share of the toe's reach. Own. */
const ROUND: number = 0.25;

/** A length, and nothing below zero, without an edge between both. */
function soften(length: number, soft: number): number {
  const ratio: number = length / soft;
  if (ratio <= -38) return 0;
  if (ratio >= 38) return length;
  return soft *
    AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(ratio));
}
