import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";
import { humanConicSectionPrepare } from "../../conic/conic-section/humanConicSectionPrepare";
import type { IHumanTipDomeParams } from "./IHumanTipDomeParams";
import { humanTipDomeStart } from "./humanTipDomeStart";

/**
 * Apply a proportional half-ellipsoid distal tip dome and optional corner
 * shoulder regularization to any conic-loft digit family.
 *
 * Mathematical and anatomical basis:
 * - Reads the section's mean extreme reach `R(s)` (average of the four guide
 *   coordinate magnitudes `|u_+u|, |v_+v|, |u_-u|, |v_-v|`) along the family's
 *   natural cubic wall splines.
 * - Solves `pole - from = params.lengthOverReach * R(from)` via
 *   `humanTipDomeStart`, bounded above by the family's final wall knot and
 *   below by its second knot (`knots[1]`).
 * - When `params.leastShoulder` is supplied, constrains the section layout's
 *   `least` shoulder bound and activates `params.corneredPhaseTurnRad` only if
 *   any stored shoulder knot fell below `params.leastShoulder`.
 *
 * Provisional limitation: per-digit-group `params` presets remain `Own` /
 * `ESTIMATE` single-specimen ratios pending multi-subject distal pad fitting.
 */
export function applyHumanDigitTipDome(
  family: IAutoMovieHumanConicLoft.IFamily,
  params: IHumanTipDomeParams,
): IAutoMovieHumanConicLoft.IFamily {
  if (!Number.isFinite(params.lengthOverReach) || params.lengthOverReach <= 0)
    throw new Error("digit tip dome requires positive lengthOverReach");
  if (!Number.isSafeInteger(params.capRings) || params.capRings < 2)
    throw new Error("digit tip dome requires an integer capRings of at least 2");
  if (
    params.leastShoulder !== undefined &&
    !(params.leastShoulder > 0 && params.leastShoulder < 1)
  )
    throw new Error("digit tip dome leastShoulder must lie in (0, 1)");
  if (
    params.corneredPhaseTurnRad !== undefined &&
    (!Number.isFinite(params.corneredPhaseTurnRad) ||
      params.corneredPhaseTurnRad <= 0)
  )
    throw new Error(
      "digit tip dome corneredPhaseTurnRad must be strictly positive",
    );
  const end: IAutoMovieHumanConicLoft.ITip | null = family.tips?.[1] ?? null;
  if (end === null)
    throw new Error(
      "digit tip dome requires a distal tip entry on family " + family.name,
    );
  if (family.knots.length < 2)
    throw new Error(
      "digit tip dome requires at least two knots on family " + family.name,
    );

  const last: number = family.knots.at(-1)!;
  const read: (s: number) => number[] = humanConicLoftReader(family);
  const resolve: (
    fields: readonly number[],
  ) => IAutoMovieHumanConicSection.IChain = humanConicSectionPrepare(
    family.layout,
  );

  function reach(station: number): number {
    const chain: IAutoMovieHumanConicSection.IChain = resolve(
      read(Math.min(station, last)),
    );
    return (
      chain.guides.reduce(
        (sum: number, g: number, q: number): number =>
          sum + Math.abs(chain.input.points[g]![q % 2]!),
        0,
      ) / 4
    );
  }

  const from: number = Math.min(
    humanTipDomeStart(
      reach,
      end.tip,
      params.lengthOverReach,
      family.knots[1]!,
      params.halvings,
    ).from,
    last,
  );

  const nextTips: [
    IAutoMovieHumanConicLoft.ITip | null,
    IAutoMovieHumanConicLoft.ITip | null,
  ] = [family.tips?.[0] ?? null, { ...end, from, rings: params.capRings }];

  if (params.leastShoulder === undefined) {
    return {
      ...family,
      tips: nextTips,
    };
  }

  const leastShoulder: number = params.leastShoulder;
  const layout: IAutoMovieHumanConicSection.ILayout = {
    ...family.layout,
    least: leastShoulder,
  };
  const { shoulders }: { shoulders: number } = humanConicSectionOffsets(
    family.layout,
  );
  const cornered: boolean = family.values
    .slice(shoulders)
    .some((field: number[]): boolean =>
      field.some((x: number): boolean => x < leastShoulder),
    );

  return {
    ...family,
    layout,
    ...(cornered && params.corneredPhaseTurnRad !== undefined
      ? { turn: params.corneredPhaseTurnRad }
      : {}),
    tips: nextTips,
  };
}
