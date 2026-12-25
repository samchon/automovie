import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";

const RADIAN: number = Math.PI / 180;

/**
 * Place a frame and tell how each unknown moves it.
 *
 * The rule that gives a frame its velocity from its links gives each column as well, with
 * the column of the links in place of their velocity. The rates of everything that is no
 * unknown make the last column.
 */
export function moveFrameColumns(
  scene: IMeasuringScene,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IMovedFrame> {
  const placed: IAutoMovieStagingResult<Rule.IFramePlace> = placeFrame(
    scene.placing,
    frame,
  );
  if (!placed.success) return placed;
  const { at, sources, given } = placed.value;
  const count: number = scene.width + 1;
  const columns: Float64Array = new Float64Array(6 * count);
  let drifts: boolean = given !== null;
  given?.forEach((value: number, row: number): void => {
    columns[count * row + scene.width] = value;
  });
  for (const { body, link, matrix } of sources) {
    const own: IMeasuringScene.IColumns | undefined = scene.columns.find(
      (one) => one.body === body,
    );
    const { velocity, rates }: IAutoMovieResolvedPose.IBody = scene.pose.bodies.find(
      (one) => one.body === body,
    )!;
    if (velocity === null || rates === null) {
      drifts = false;
      if (own === undefined) continue;
    }
    const mass: boolean = link < 0;
    const moves: Float64Array = mass
      ? scene.placing.links[body]!.mass!.derivative
      : scene.moves.get(body)!.get(link)!;
    const rows: number = mass ? 3 : 6;
    const stride: number = moves.length / rows;
    const add = (freedom: number, rate: number, column: number): void => {
      for (let inner: number = 0; inner < rows; ++inner) {
        const moved: number = moves[stride * inner +
          freedom]! *
          rate *
          (inner < 3 ? 1 : RADIAN);
        if (moved === 0) continue;
        for (let row: number = 0; row < 6; ++row)
          columns[count * row +
          column] = columns[count * row +
          column]! + matrix[6 * row +
          inner]! * moved;
      }
    };
    own?.freedoms.forEach((freedom: number, index: number): void =>
      add(freedom, 1, own.first + index),
    );
    if (velocity === null || rates === null) continue;
    const free: ReadonlySet<number> = new Set(own?.freedoms);
    const { linear, angular } = velocity;
    [linear.x, linear.y, linear.z, angular.x, angular.y, angular.z, ...rates].forEach(
      (rate: number, freedom: number): void => {
        if (rate !== 0 && !free.has(freedom)) add(freedom, rate, scene.width);
      },
    );
  }
  return { ...placed, value: { at, columns, drifts } };
}
