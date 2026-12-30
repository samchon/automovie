import type { IAutoMoviePartUse } from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { HIGH_JUMP_BANDS } from "../track-apparatus/HIGH_JUMP_BANDS";

type Measure = IStandingBodies.Measure;
type Point = IStandingBodies.Point;

const size = (dimension: AutoMovieArchetypeHighJump.Dimension): IStandingBodies.Measure =>
  publishedSize(HIGH_JUMP_BANDS.poleVault[dimension]!);

/**
 * The box that a pole is planted in, sunk in the runway before the origin.
 *
 * Its floor slopes from the runway down to the foot of the stop board and narrows on the way.
 * The stop board rises from there to the zero line at the origin and widens, and a side on
 * either hand fills the triangle between them and the runway. Every inside face runs through
 * the corners that the rule measures, with the thickness of its plate behind it.
 *
 * @param input The sizes; those of the rule when absent.
 * @param matter What the plates are made of.
 */
export function vaultBox(
  input: AutoMovieArchetypeHighJump.IPartParams,
  matter: Omit<IStandingBodies.IWeighed, "shape" | "at" | "turn">,
): Required<Pick<IStandingBodies.IBody, "solids" | "sites">> & {
  sizing: Pick<IAutoMoviePartUse, "draw" | "bindings">;
} {
  const {
    plateThickness = 0.02,
    boxLength = size("boxLength"),
    boxFloor = size("boxFloor"),
    boxDepth = size("boxDepth"),
    boxWidth = size("boxWidth"),
    boxEnd = size("boxEnd"),
    boxTop = size("boxTop"),
  } = input;
  // The length of the floor is measured along its slope.
  const footAt: Measure = M.less({ dimension: "boxRun" }, boxLength);
  const front = (side: number): Point => [M.times(M.times(0.5, side), boxWidth), 0, M.times(-1, boxLength)];
  const foot = (side: number): Point => [M.times(M.times(0.5, side), boxEnd), M.times(-1, boxDepth), footAt];
  const top = (side: number): Point => [M.times(M.times(0.5, side), boxTop), 0, 0];
  /** A plate between corners of its inside face and the same ones the thickness behind it. */
  const plate = (
    corners: readonly Point[],
    [x, y, z]: readonly [number, number, number],
  ): IStandingBodies.IWeighed => ({
    ...matter,
    shape: {
      type: "convex",
      points: corners
        .flatMap(([a, b, c]): readonly Point[] => [
          [a, b, c],
          [
            M.plus(a, M.times(x, plateThickness)),
            M.plus(b, M.times(y, plateThickness)),
            M.plus(c, M.times(z, plateThickness)),
          ],
        ])
        .map(([a, b, c]) => ({ x: a, y: b, z: c })),
    },
  });
  return {
    sizing: {
      bindings: { boxFloor, boxDepth },
      draw: {
        family: "vaultBox",
        units: { boxFloor: "m", boxDepth: "m", boxRun: "m" },
        laws: {
          boxRun: { type: "offset", distance: "boxFloor", perpendicular: "boxDepth", sense: "positive" },
        },
      },
    },
    solids: {
      boxFloor: plate([front(1), front(-1), foot(1), foot(-1)], [0, -1, 0]),
      boxStop: plate([foot(1), foot(-1), top(1), top(-1)], [0, 0, 1]),
      leftBoxSide: plate([front(1), foot(1), top(1)], [1, 0, 0]),
      rightBoxSide: plate([front(-1), foot(-1), top(-1)], [-1, 0, 0]),
    },
    sites: { box: { at: [0, M.times(-1, boxDepth), footAt], surface: { type: "point" } } },
  };
}
