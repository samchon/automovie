import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbRootStrip } from "@automovie/interface";

import { basis } from "./basis";

export function strip(
  input: IAutoMovieHumanLimbRootStrip.IInputs,
): IAutoMovieHumanLimbRootStrip.IStrip {
  const { start, end }: IAutoMovieHumanLimbRootStrip.IInputs = input;
  if (start.length !== end.length)
    throw new Error("A root strip needs one end per start");

  // Each column's ends are reparametrized so that its speed there is its
  // chord: the derivatives become `lambda f` and `lambda^2 s` with
  // `lambda = chord / |f|`, which keeps the owner's tangent and curvature
  // vector (G2) whatever the owner's own speed, where the skin lies nearly
  // in the ring's plane and its station derivative grows without bound.
  const columns: IStripColumn[] = start.map(
    (
      c: IAutoMovieHumanLimbRootStrip.IJet,
      m: number,
    ): {
      c: IAutoMovieHumanLimbRootStrip.IJet;
      a: IAutoMovieHumanLimbRootStrip.IJet;
      lc: number;
      la: number;
    } => {
      const a: IAutoMovieHumanLimbRootStrip.IJet = end[m]!;
      const chord: number = length(a.point, c.point);

      return { c, a, lc: speed(chord, c.first), la: speed(chord, a.first) };
    },
  );

  return {
    ring: (w: number): AutoMovieVector3Tuple[] => {
      const h: number[] = basis(w);

      return columns.map(
        ({
          c,
          a,
          lc,
          la,
        }: {
          c: IAutoMovieHumanLimbRootStrip.IJet;
          a: IAutoMovieHumanLimbRootStrip.IJet;
          lc: number;
          la: number;
        }): AutoMovieVector3Tuple =>
          [0, 1, 2].map(
            (k: number): number =>
              h[0]! * c.point[k]! +
              h[1]! * lc * c.first[k]! +
              h[2]! * lc * lc * c.second[k]! +
              h[3]! * la * la * a.second[k]! +
              h[4]! * la * a.first[k]! +
              h[5]! * a.point[k]!,
          ) as AutoMovieVector3Tuple,
      );
    },
  };
}

/*
 * The scale that gives a derivative a speed equal to a chord.
 * Parameter chord: The column's chord, mm.
 * Parameter first: The owner's first derivative there.
 * Returns: The scale, the chord itself where the derivative vanishes.
 */
function speed(chord: number, first: AutoMovieVector3Tuple): number {
  const f: number = Math.hypot(first[0], first[1], first[2]);

  return f > 0 ? chord / f : chord;
}

/*
 * The distance between two points.
 * Parameter a: One point, mm.
 * Parameter b: The other, mm.
 * Returns: The distance, mm.
 */
function length(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

interface IStripColumn {
  c: IAutoMovieHumanLimbRootStrip.IJet;
  a: IAutoMovieHumanLimbRootStrip.IJet;
  lc: number;
  la: number;
}
