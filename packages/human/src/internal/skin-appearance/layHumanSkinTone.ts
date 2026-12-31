import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieMesh } from "@automovie/interface";

import { HUMAN_LID_OWNERS } from "../eye-rig/HUMAN_LID_OWNERS";
import { HUMAN_LID_RING } from "../eye-rig/HUMAN_LID_RING";
import { stationOnHumanChart } from "../skin-rig/stationOnHumanChart";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";

/** A material base and the factors over it, every factor at most one. */
interface ITone {
  readonly base: readonly [number, number, number];
  readonly factors: Float32Array;
}

/**
 * ESTIMATE: vascular tarsal mucosa tint on the visible eyelid margin relative to the wearer's skin.
 * When `lipRatio` is available, each channel blends `MUCOSA_BASE` with `MUCOSA_LIP_WEIGHT` times
 * the wearer's own vermilion-to-skin ratio so dark skin never gets a chalky-pale waterline; when
 * absent, fallback warm rose ratios are used.
 */
const MUCOSA_FALLBACK_RED: number = 0.96;
const MUCOSA_FALLBACK_GREEN_BLUE: number = 0.72;
const MUCOSA_BASE: number = 0.45;
const MUCOSA_LIP_WEIGHT: number = 0.55;

/** ESTIMATE: eyelid ring turn shares (multiples of `HUMAN_LID_RING.front`) for inner conjunctiva, waterline margin, and lash line. */
const LID_INNER_FADE_SHARE: number = 0.25;
const LID_MARGIN_START_SHARE: number = 0.45;
const LID_MARGIN_END_SHARE: number = 1.15;
const LID_LASH_INNER_WIDTH_SHARE: number = 0.45;
const LID_LASH_OUTER_WIDTH_SHARE: number = 1.15;
const LID_LASH_RAMP_END_SHARE: number = 0.75;

/** ESTIMATE: ciliary lash-line melanin/depth darkening along the upper and lower lid margins. */
const UPPER_LASH_DEPTH: number = 0.34;
const LOWER_LASH_DEPTH: number = 0.14;

/**
 * Put the resolved tone on a base that no vertex exceeds. A mesh colour may not
 * pass one, while a palm is lighter than the ordinary skin and the conjunctiva
 * lighter still. The posterior lining behind the lids is eyeball conjunctiva,
 * while the visible lid margin takes a melanin-harmonised vascular mucosa tint
 * and the ciliary lash line carries subtle natural darkening.
 */
export function layHumanSkinTone(
  mesh: IAutoMovieMesh,
  skin: readonly [number, number, number],
  paint: IHumanSkinPaint | undefined,
  lids: {
    readonly color: readonly number[];
    readonly prepared: Pick<IAutoMovieHumanPreparedSkin, "coordinates" | "owners" | "stationSpans">;
    readonly lipRatio: readonly [number, number, number] | null;
  } | null,
): ITone {
  const own: ArrayLike<number> | undefined = mesh.colors;
  const length: number = mesh.positions.length;
  const factors: Float32Array = own === undefined
    ? new Float32Array(length).fill(1)
    : Float32Array.from(own);
  if (paint !== undefined) {
    const paintVertices: Uint32Array = paint.vertices;
    const paintFactors: Float32Array = paint.factors;
    for (let row: number = 0; row < paintVertices.length; ++row) {
      const dst: number = 3 * paintVertices[row]!;
      const src: number = 3 * row;
      factors[dst] = paintFactors[src]!;
      factors[dst + 1] = paintFactors[src + 1]!;
      factors[dst + 2] = paintFactors[src + 2]!;
    }
  }
  const base: [number, number, number] = [...(paint?.base ?? skin)];
  if (lids !== null) {
    const { color, prepared, lipRatio }: typeof lids = lids;
    const { coordinates, owners }: typeof prepared = prepared;
    const isLid: readonly boolean[] = owners.map((name: string): boolean =>
      HUMAN_LID_OWNERS.has(name),
    );
    const front: number = HUMAN_LID_RING.front;
    const halfStations: number = HUMAN_LID_RING.stations / 2;
    const conjRatio0: number = color[0]! / base[0];
    const conjRatio1: number = color[1]! / base[1];
    const conjRatio2: number = color[2]! / base[2];
    // Vascular tarsal mucosa tint relative to the wearer's own skin (never chalky pale on dark skin).
    const mucosa0: number = lipRatio === null
      ? MUCOSA_FALLBACK_RED
      : MUCOSA_BASE + MUCOSA_LIP_WEIGHT * Math.min(1, lipRatio[0]);
    const mucosa1: number = lipRatio === null
      ? MUCOSA_FALLBACK_GREEN_BLUE
      : MUCOSA_BASE + MUCOSA_LIP_WEIGHT * Math.min(1, lipRatio[1]);
    const mucosa2: number = lipRatio === null
      ? MUCOSA_FALLBACK_GREEN_BLUE
      : MUCOSA_BASE + MUCOSA_LIP_WEIGHT * Math.min(1, lipRatio[2]);
    const vertexCount: number = coordinates.length / 3;
    for (let v: number = 0; v < vertexCount; ++v) {
      if (!isLid[coordinates[3 * v]!]) continue;
      const station: number = stationOnHumanChart(prepared, v);
      const turn: number = coordinates[3 * v + 2]! / (2 * Math.PI);
      const dst: number = 3 * v;
      // Inner posterior palpebral conjunctiva (touching the eyeball behind the lid).
      const inner: number = turn > 0.5
        ? 1
        : 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, LID_INNER_FADE_SHARE * front, turn);
      if (inner > 0) {
        factors[dst] = factors[dst]! + inner * (conjRatio0 - factors[dst]!);
        factors[dst +
          1] =
          factors[dst +
          1]! + inner * (conjRatio1 -
          factors[dst +
          1]!);
        factors[dst +
          2] =
          factors[dst +
          2]! + inner * (conjRatio2 -
          factors[dst +
          2]!);
      }
      if (turn > 0 && turn <= 0.5) {
        // Visible lid margin / waterline: warm vascular mucosa matched to the wearer's melanin.
        const margin: number =
          (1 -
            inner) *
            (1 -
            AutoMovieGeometryUnitStepOperations.smoothstepBetween(LID_MARGIN_START_SHARE * front, LID_MARGIN_END_SHARE * front, turn));
        if (margin > 0) {
          factors[dst] = factors[dst]! * (1 + margin * (mucosa0 - 1));
          factors[dst + 1] = factors[dst + 1]! * (1 + margin * (mucosa1 - 1));
          factors[dst + 2] = factors[dst + 2]! * (1 + margin * (mucosa2 - 1));
        }
        // Keep lash pigmentation here. Render measures fold occlusion from the posed lids.
        const isUpper: boolean = station > halfStations - 0.5 &&
          station < HUMAN_LID_RING.stations - 0.5;
        const along: number = isUpper
          ? (station - (halfStations - 0.5)) / halfStations
          : (station + 0.5) / halfStations;
        const cornerFade: number = AutoMovieGeometryMath.sin(
          Math.PI * AutoMovieGeometryMath.clamp(along, 0, 1),
        );
        const u: number = (turn -
          front) /
          ((turn < front ? LID_LASH_INNER_WIDTH_SHARE : LID_LASH_OUTER_WIDTH_SHARE) *
          front);
        const lashBand: number =
          AutoMovieGeometryUnitStepOperations.smoothstepBetween(LID_INNER_FADE_SHARE * front, LID_LASH_RAMP_END_SHARE * front, turn) *
          AutoMovieGeometryMath.exp(-(u * u));
        const lidShade: number = 1 -
          (isUpper ? UPPER_LASH_DEPTH : LOWER_LASH_DEPTH) * cornerFade * lashBand;
        if (lidShade < 1) {
          factors[dst] = factors[dst]! * lidShade;
          factors[dst + 1] = factors[dst + 1]! * lidShade;
          factors[dst + 2] = factors[dst + 2]! * lidShade;
        }
      }
    }
  }
  for (let c: number = 0; c < 3; ++c) {
    let most: number = lids === null ? 0 : lids.color[c]! / base[c]!;
    for (let i: number = c; i < length; i += 3)
      most = Math.max(most, factors[i]!);
    if (most <= 1) continue;
    base[c] = Math.min(1, base[c]! * most);
    for (let i: number = c; i < length; i += 3)
      factors[i] = Math.min(1, factors[i]! / most);
  }
  return { base, factors };
}
