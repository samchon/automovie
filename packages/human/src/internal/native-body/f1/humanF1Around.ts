import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

/**
 * Original non-native pose producer; no supplied native field falls back
 * through this path.
 */
export function humanF1Around(
  outline: [number, number][],
  columns: number,
  margin: number | ((clock: number) => number),
  radius: number,
  sense: 1 | -1,
): IAutoMovieConstructionPortLoop {
  function span(c: 0 | 1): [number, number] {
    return [
      Math.min(...outline.map((q: [number, number]): number => q[c])),
      Math.max(...outline.map((q: [number, number]): number => q[c])),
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

  // Each outline point by its clock on that ellipse and its distance from the centre as a share of the ellipse's.
  const polar: [number, number][] = outline
    .map((q: [number, number]): [number, number] => {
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
      // The outline's two points on either side of the clock; round the turn's end, its last point and its first.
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

      // The margin as a share of the ellipse's own distance at this clock.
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
