import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { spanHumanBrow } from "./spanHumanBrow";

/**
 * Place the average face's brow over one eye.
 *
 * A generated head has no landmarks but its eye corners, so `spanHumanBrow` tells the
 * stations from them.
 *
 * @param skin Skin whose eye frames are read.
 * @param surface Rest skin.
 * @param boundaries Lid margins of that skin.
 * @param side The wearer's side.
 * @returns The line, or null without the eye's frame or corners. The source
 *   refuses a brow that does not stand over the eye. Here it is marked.
 */
export function fitHumanBrowLine(
  skin: Pick<IHumanBrowSkin, "restBones">,
  surface: Pick<IHumanBrowSurface, "positions">,
  boundaries: IHumanLidBoundaries,
  side: "left" | "right",
): IHumanBrowLine | null {
  const sign: number = side === "right" ? 1 : -1;
  const eye: IAutoMovieResolvedBone | undefined = skin.restBones.find(
    (frame: IAutoMovieResolvedBone): boolean => frame.bone === `${side}Eye`,
  );
  const paths: [number[], number[]] | undefined = boundaries.margins.get(sign);
  if (eye === undefined || paths === undefined) return null;
  const centre: IAutoMovieVector3 = eye.worldPosition;
  const margin: [number, number][] = paths.flat().map(
    (vertex: number): [number, number] => [
      sign * surface.positions[3 * vertex + 2]!,
      surface.positions[3 * vertex + 1]!,
    ],
  );
  function corner(direction: 1 | -1): [number, number] {
    return margin.reduce(
      (best: [number, number], point: [number, number]): [number, number] =>
        direction * point[0] > direction * best[0] ? point : best,
    );
  }
  const corners: [number, number][] = [corner(-1), corner(1)];
  if (corners[0]![0] <= 0 || corners[0]![0] >= corners[1]![0]) return null;

  const stations: [number, number][] = spanHumanBrow(corners[0]!, corners[1]!);

  const span: number = stations.at(-1)![0] - stations[0]![0];
  const middle: number = stations.reduce(
    (sum: number, station: [number, number]): number => sum + station[0] / stations.length,
    0,
  );
  const lowest: number = Math.min(
    ...stations.map((station: [number, number]): number => station[1]),
  );
  const strays: boolean =
    Math.abs(middle - sign * centre.z) > 0.35 * span ||
    lowest < centre.y + 0.085 * span;
  return { stations, front: centre.x, strays };
}
