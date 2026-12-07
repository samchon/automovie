import type {
  IAutoMovieModel,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEngineGeometry,
} from "../../geometry/AutoMovieEngineGeometry";
import { compose } from "../matrix/matrix4/compose";
import { multiply } from "../matrix/matrix4/multiply";
import { position } from "../matrix/matrix4/position";
import type { IPreparedPartBox } from "./IPreparedPartBox";
import { placedPartBox } from "./placedPartBox";

/*
 * The world box one drawn part fills, or null when it has no vertex.
 */
export function preparePlacedPartBoxes(
  model: IAutoMovieModel | undefined,
): (world: number[]) => IAutoMovieSubjectBox[] {
  const parts: IPreparedPartBox[] = [];
  for (const part of model?.parts ?? []) {
    const positions: readonly number[] = AutoMovieEngineGeometry.realizeGeometry(
      part.geometry,
    ).mesh.positions;
    if (positions.length < 3) continue;
    const local: number[] | null = part.transform === null
      ? null
      : compose(
          part.transform.translation,
          part.transform.rotation,
          part.transform.scale,
        );
    parts.push({ positions, local });
  }
  return (world: number[]): IAutoMovieSubjectBox[] => {
    if (parts.length > 0) return parts.map(({ positions, local }) =>
      placedPartBox(positions, local === null ? world : multiply(world, local)),
    );
    const origin: IAutoMovieVector3 = position(world);
    return [{ min: { ...origin }, max: { ...origin } }];
  };
}
