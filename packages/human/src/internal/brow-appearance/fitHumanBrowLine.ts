import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { HUMAN_BROW_LANDMARKS } from "./HUMAN_BROW_LANDMARKS";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";

/**
 * Place the average face's brow over one eye.
 *
 * `brow_layout` in CharBaby's blender/brow_attachment.py at 047e164d (MIT,
 * Copyright (c) 2026 charbaby contributors) takes the middle of five landmark
 * pairs of a fitted face. A generated head has no landmarks but its eye
 * corners, so MediaPipe's average face is scaled and raised until its corners
 * lie closest to them, by least squares. That is the alignment of MediaPipe's
 * own face geometry (Procrustes) for two mirrored sides, which leave no turn
 * and no sideways shift. Its brow then gives the stations.
 *
 * @param skin Skin whose eye frames are read.
 * @param surface Rest skin.
 * @param boundaries Lid margins of that skin.
 * @param side The wearer's side.
 * @throws {Error} Without the eye's frame or corners, or if the placed brow
 *   does not stand over the eye, as the source refuses it.
 */
export function fitHumanBrowLine(
  skin: Pick<IHumanBrowSkin, "restBones">,
  surface: Pick<IHumanBrowSurface, "positions">,
  boundaries: IHumanLidBoundaries,
  side: "left" | "right",
): IHumanBrowLine {
  const sign: number = side === "right" ? 1 : -1;
  const frames: IAutoMovieResolvedBone[] = skin.restBones.filter(
    (frame: IAutoMovieResolvedBone): boolean => frame.bone === `${side}Eye`,
  );
  if (frames.length !== 1) throw new Error(`${side} brow needs one eye frame`);
  const centre: IAutoMovieVector3 = frames[0]!.worldPosition;
  const paths: [number[], number[]] | undefined = boundaries.margins.get(sign);
  if (paths === undefined) throw new Error(`${side} brow needs two canthi`);
  const margin: [number, number][] = paths.flat().map((vertex: number): [number, number] => [
    sign * surface.positions[3 * vertex + 2]!, surface.positions[3 * vertex + 1]!,
  ]);
  function corner(direction: 1 | -1): [number, number] {
    return margin.reduce((best: [number, number], point: [number, number]): [number, number] =>
      direction * point[0] > direction * best[0] ? point : best);
  }
  const corners: [number, number][] = [corner(-1), corner(1)];
  if (!(corners[0]![0] > 0 && corners[0]![0] < corners[1]![0]))
    throw new Error(`${side} brow needs two canthi`);

  const { canthi, edges }: typeof HUMAN_BROW_LANDMARKS = HUMAN_BROW_LANDMARKS;
  const from: number = (canthi[0][1] + canthi[1][1]) / 2;
  const to: number = (corners[0]![1] + corners[1]![1]) / 2;
  let shared: number = 0;
  let size: number = 0;
  canthi.forEach(([lateral, height]: readonly [number, number], k: number): void => {
    shared += lateral * corners[k]![0] + (height - from) * (corners[k]![1] - to);
    size += lateral * lateral + (height - from) * (height - from);
  });
  const scale: number = shared / size;
  const stations: [number, number][] = edges.map((
    [lower, upper]: (typeof edges)[number],
  ): [number, number] => [
    scale * (lower[0] + upper[0]) / 2,
    to + scale * ((lower[1] + upper[1]) / 2 - from),
  ]);

  const span: number = stations.at(-1)![0] - stations[0]![0];
  const middle: number = stations.reduce(
    (sum: number, station: [number, number]): number => sum + station[0] / stations.length, 0,
  );
  const lowest: number = Math.min(...stations.map((station: [number, number]): number => station[1]));
  if (
    !(Math.abs(middle - sign * centre.z) <= 0.35 * span) ||
    !(lowest >= centre.y + 0.085 * span)
  )
    throw new Error(`${side} brow does not stand over its eye`);
  return { stations, front: centre.x };
}
