import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Minimum number of sampling cells across the physical toe gap so facing skins do not bridge.
 * Skins facing each other join across up to two cells, so resolving the gap requires at least three cells.
 */
const MIN_GAP_CELLS: number = 3;
/** Physical rest gap between adjacent toes (and overlap inside the web) at reference adult foot scale, in millimetres. */
const PHYSICAL_GAP: number = MIN_GAP_CELLS * HUMAN_DIGIT_DETAIL;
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
    ? HUMAN_DIGIT_DETAIL * scale
    : gap / MIN_GAP_CELLS;
  if (
    options.detail !== undefined &&
    (options.gap === undefined
      ? options.detail > maxDetail
      : MIN_GAP_CELLS * options.detail > gap)
  )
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
    return { ...toe, at: (place, direction) => {
      const point: AutoMovieVector3Tuple = toe.at(place, direction);
      let origin: AutoMovieVector3Tuple | undefined;
      let ray: AutoMovieVector3Tuple | undefined;
      return beside.reduce<AutoMovieVector3Tuple>((moved, other) => {
        const level: number | null = other.placeOf(point);
        if (level === null) return moved;
        origin ??= toe.frame(place).origin;
        const bone = origin;
        const next: AutoMovieVector3Tuple = other.frame(level).origin;
        const difference = V.sub(next, bone);
        const across: AutoMovieVector3Tuple | null = V.unit(difference);
        if (!across) return moved;
        const apart: number = V.dot(across, difference);
        // Each toe reaches as far towards the other bone as that bone does not stand out of it.
        const [own, its]: [number, number] = [apart - toe.over(next, place), apart - other.over(bone, level)];
        ray ??= V.sub(point, bone);
        const out: number = V.dot(across, ray);
        const share = U.smoothstepBetween(WEB.from, WEB.to, (place + level) / 2);
        const back: number = share === 0 ? 0 : share * soften(out - (own - its + apart - gap) / 2, soft);
        let web: number = 0;
        if (share < 1) {
          const lift = (1 - share) * soften(apart - own - its + gap, soft) / 2;
          if (lift !== 0) {
            const offset: number = (own - out) / (ROUND * own);
            web = lift * AutoMovieGeometryMath.exp(-(offset * offset));
          }
        }
        return web === back ? moved : V.add(moved, V.scale(across, web - back));
      }, point);
    } };
  });
}

/** The web runs out round a toe over this share of the toe's reach. Own. */
const ROUND: number = 0.25;

/** A length, and nothing below zero, without an edge between both. */
function soften(length: number, soft: number): number {
  return soft *
    AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(length / soft));
}
