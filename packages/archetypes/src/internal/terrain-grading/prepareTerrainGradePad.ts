import {
  AutoMovieEnginePlanarRegion,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMoviePlanarPoint,
  IAutoMovieTerrainRecipe,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainGradePad } from "./ITerrainGradePad";

/**
 * Resolve a local pad ring through its optional named pose and establish its
 * plateau height.
 *
 * @param context The terrain's world placement and anchor lookup.
 * @param size The parcel's plan size, metres.
 * @param family The recipe family the pad is named in, `pads` or `water`.
 * @param name The pad's recipe key.
 * @param pad The authored pad.
 * @returns The pad in world plan coordinates with its level and shoulder.
 * @throws {Error} When the pad's frame is not upright, its ring is not a simple
 *   region inside the parcel, or its shoulder is not positive.
 */
export function prepareTerrainGradePad(
  context: IAutoMovieEnvironmentModule.IContext,
  size: IAutoMovieTerrainRecipe.ISize,
  family: string,
  name: string,
  pad: IAutoMovieTerrainRecipe.IPad,
): ITerrainGradePad {
  const id: string = `${context.id}/${family}/${name}`;
  const frame: IAutoMovieTransform =
    pad.at === undefined ? context.frame : context.anchor(pad.at);
  if (frame.rotation.x !== 0 || frame.rotation.z !== 0)
    throw new Error(`Terrain grade "${id}" requires an upright pad frame.`);
  const outline: IAutoMoviePlanarPoint[] = pad.outline.map(
    ({ x, z }: IAutoMovieTerrainRecipe.IXzPoint): IAutoMoviePlanarPoint => {
      const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        {
          x,
          y: 0,
          z,
        },
      );
      return {
        x: frame.translation.x + point.x,
        y: frame.translation.z + point.z,
      };
    },
  );
  const failure: string | null = AutoMovieEnginePlanarRegion.failure(
    {
      outer: outline,
    },
    id,
  );
  if (failure !== null) throw new Error(failure);
  const origin: IAutoMovieVector3 = context.frame.translation;
  if (
    outline.some(
      (point: IAutoMoviePlanarPoint): boolean =>
        point.x < origin.x ||
        point.y < origin.z ||
        point.x > origin.x + size.width ||
        point.y > origin.z + size.depth,
    )
  )
    throw new Error(`Terrain grade "${id}" is outside its parcel.`);
  const height: number =
    pad.height === undefined
      ? frame.translation.y
      : typeof pad.height === "number"
        ? context.frame.translation.y + pad.height
        : pad.height.type === "local"
          ? context.frame.translation.y + pad.height.height
          : context.anchor(pad.height.anchor).translation.y;
  const shoulder: number = pad.shoulder ?? 1;
  if (shoulder <= 0)
    throw new Error(
      `Terrain grade "${id}" requires a height and positive shoulder.`,
    );
  return { id, outline, height, shoulder, cut: pad.cut ?? false };
}
