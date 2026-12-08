import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

/**
 * Build a star-shaped port loop on a cylindrical host chart `(stationMm, phaseRad)`
 * by bounding a sampled outline in an axis-aligned chart ellipse and adding a
 * metric-weighted outward margin `margin(clock)` converted via the host
 * cylinder metric `ds^2 + (radius * dphi)^2`.
 *
 * Mathematical basis (`Derived`):
 * - Maps each outline point `(s, phi)` into normalized ellipse coordinates
 *   `x = (s - s_c) / a_s`, `y = sense * (phi - phi_c) / a_phi` and interpolates
 *   the polar radial share `r(clock)` periodically across `columns` clocks.
 * - Converts a physical outward margin `m` (mm) into a dimensionless radial
 *   share increment `m / hypot(a_s cos(clock), a_phi * radius * sin(clock))`,
 *   matching the first fundamental form of a cylinder of radius `radius`.
 */
export function buildHumanPortLoopFromOutline(
  outline: readonly (readonly [number, number])[],
  columns: number,
  margin: number | ((clock: number) => number),
  radius: number,
  sense: 1 | -1,
): IAutoMovieConstructionPortLoop {
  if (outline.length < 3 || columns < 3 || !(radius > 0))
    throw new Error(
      "port loop requires at least 3 outline points, 3 columns, and positive radius",
    );
  function span(c: 0 | 1): [number, number] {
    return [
      Math.min(...outline.map((q): number => q[c])),
      Math.max(...outline.map((q): number => q[c])),
    ];
  }
  const [stations, phases]: [number, number][] = [span(0), span(1)];
  const centre: [number, number] = [
    (stations[0] + stations[1]) / 2,
    (phases[0] + phases[1]) / 2,
  ];
  const semi: [number, number] = [
    (stations[1] - stations[0]) / 2,
    (phases[1] - phases[0]) / 2,
  ];
  if (!(semi[0] > 0 && semi[1] > 0))
    throw new Error("port loop outline must have positive station and phase spans");
  const polar: [number, number][] = outline
    .map((q): [number, number] => {
      const x: number = (q[0] - centre[0]) / semi[0];
      const y: number = (sense * (q[1] - centre[1])) / semi[1];
      return [
        (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI),
        Math.hypot(x, y),
      ];
    })
    .sort((a: [number, number], b: [number, number]): number => a[0] - b[0]);
  const shape: number[] = Array.from(
    { length: columns },
    (_: unknown, k: number): number => {
      const clock: number = (2 * Math.PI * k) / columns;
      const after: number = polar.findIndex(
        (q: [number, number]): boolean => q[0] >= clock,
      );
      const [a, b]: [number, number][] =
        after > 0
          ? [polar[after - 1]!, polar[after]!]
          : after === 0
            ? [[polar.at(-1)![0] - 2 * Math.PI, polar.at(-1)![1]], polar[0]!]
            : [polar.at(-1)!, [polar[0]![0] + 2 * Math.PI, polar[0]![1]]];
      const share: number =
        b[0] === a[0]
          ? a[1]
          : a[1] + ((b[1] - a[1]) * (clock - a[0])) / (b[0] - a[0]);
      return (
        share +
        (typeof margin === "number" ? margin : margin(clock)) /
          Math.hypot(
            semi[0] * Math.cos(clock),
            semi[1] * radius * Math.sin(clock),
          )
      );
    },
  );
  return {
    centre: { station: centre[0] / 1000, phase: centre[1] },
    semi: { stationMetres: semi[0] / 1000, phaseRadians: semi[1] },
    sense,
    shape,
  };
}
