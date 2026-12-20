import { AutoMovieGeometryLoftRelief } from "@automovie/geometry";
import type {
  IAutoMovieHumanLegReliefWindow,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanLegStationsHeightAt } from "../leg-stations/humanLegStationsHeightAt";
import { HUMAN_LEG_RELIEF_WINDOW_COUNT } from "./HUMAN_LEG_RELIEF_WINDOW_COUNT";
import { humanLegReliefWindowBump } from "./humanLegReliefWindowBump";

/**
 * The relief of a window on one leg.
 *
 * @param window The window's declaration.
 * @param input The joints and the local radius.
 * @returns The relief on the chart (station in mm, phase in radians) with its net scaled so the evaluated height at the centre is `height` radii.
 */
export function humanLegReliefWindowCreate(
  window: IAutoMovieHumanLegReliefWindow.IWindow,
  input: IAutoMovieHumanLegReliefWindow.IInput,
): IAutoMovieLoftRelief {
  if (input.radius <= 0)
    throw new Error(
      `The ${window.name} window needs a positive local radius`,
    );
  const centre: number =
    input.at ??
    humanLegStationsHeightAt(
      input.bones,
      window.segment,
      window.share,
    );
  const half: number = window.halfStation * input.radius;
  const stations: IAutoMovieLoftRelief.IRange = {
    start: centre - half,
    end: centre + half,
  };
  const first: number = wrap(window.angle - window.halfAngle);
  const phases: IAutoMovieLoftRelief.IRange = {
    start: first,
    end: first + 2 * window.halfAngle,
  };

  // Control k peaks at the window fraction (k - 1) / (n - 3), so the inner
  // controls sample the separable profile there; the outer three rings stay zero.
  const heights: number[] = [];
  for (let i: number = 0; i < HUMAN_LEG_RELIEF_WINDOW_COUNT; i++)
    for (let j: number = 0; j < HUMAN_LEG_RELIEF_WINDOW_COUNT; j++) {
      const inner: boolean =
        i >= 3 &&
          i <= HUMAN_LEG_RELIEF_WINDOW_COUNT - 4 &&
          j >= 3 &&
          j <= HUMAN_LEG_RELIEF_WINDOW_COUNT - 4;
      heights.push(
        inner
          ? humanLegReliefWindowBump((i - 1) / (HUMAN_LEG_RELIEF_WINDOW_COUNT - 3), 0.5) *
              humanLegReliefWindowBump((j - 1) / (HUMAN_LEG_RELIEF_WINDOW_COUNT - 3), 0.5)
          : 0,
      );
    }
  const unit: IAutoMovieLoftRelief = {
    name: window.name,
    stations,
    phases,
    axis: window.axis,
    rows: HUMAN_LEG_RELIEF_WINDOW_COUNT,
    columns: HUMAN_LEG_RELIEF_WINDOW_COUNT,
    heights,
  };

  // Scale the net so the evaluated height at the centre is the declared one.
  const reached: number = AutoMovieGeometryLoftRelief.height(
    unit,
    centre,
    first + window.halfAngle,
  )[0];
  const gain: number =
    reached > 0 ? (window.height * input.radius) / reached : 0;
  return { ...unit, heights: heights.map((h: number): number => h * gain) };
}

/**
 * Angle reduced to `[0, 2 pi)`.
 */
function wrap(t: number): number {
  const r: number = t % (2 * Math.PI);
  return r < 0 ? r + 2 * Math.PI : r;
}
