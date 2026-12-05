import type { AutoMovieVector2Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

/** Resolve placed directions and scale original material features. */
export function humanNativeFeatureLawResolve(
  original: readonly IAutoMovieLoftRelief[],
  placed: readonly IAutoMovieLoftRelief[],
  scale: (feature: IAutoMovieLoftRelief) => AutoMovieVector2Tuple,
  station: (s: number) => number,
): IAutoMovieLoftRelief[] {
  const directions: Map<string, IAutoMovieLoftRelief> = new Map(
    placed.map(
      (net: IAutoMovieLoftRelief): [string, IAutoMovieLoftRelief] => [
        net.name,
        net,
      ],
    ),
  );
  return original.map((net: IAutoMovieLoftRelief): IAutoMovieLoftRelief => {
    const frame: IAutoMovieLoftRelief | undefined = directions.get(net.name);
    if (frame === undefined)
      throw new Error("native placed feature directions absent: " + net.name);
    const [a, b]: AutoMovieVector2Tuple = scale(net);
    const window: [number, number] = [
      station(net.stations.start),
      station(net.stations.end),
    ];
    const along: number =
      (window[1] - window[0]) / (net.stations.end - net.stations.start);
    const amplitude: number = Math.sqrt(a * b);
    if (a <= 0 || b <= 0 || along <= 0 || Math.hypot(...frame.axis) <= 0)
      throw new Error(
        "native feature scale/window/direction is not admissible: " +
          net.name,
      );
    return {
      ...net,
      stations: { start: window[0], end: window[1] },
      axis: frame.axis,
      ...(frame.turn === undefined ? {} : { turn: frame.turn }),
      heights:
        amplitude === 1
          ? net.heights
          : net.heights.map((height: number): number => height * amplitude),
      ...(net.shift === undefined
        ? {}
        : {
            shift:
              along === 1
                ? net.shift
                : net.shift.map((shift: number): number => shift * along),
          }),
    };
  });
}
