import { AutoMovieEngineLoftRelief } from "@automovie/engine";
import type { IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkReliefNet, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanSeamCarve } from "../../../lofting/AutoMovieHumanSeamCarve";
import { AutoMovieHumanSeamUnion } from "../../../lofting/AutoMovieHumanSeamUnion";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";

import { COUNT } from "./COUNT";

export function fromFeature(
  name: string,
  feature: IAutoMovieHumanTrunkFeature,
  window: IAutoMovieHumanTrunkReliefNet.IWindow,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
): IAutoMovieLoftRelief {
  const grow: number = 2 / (COUNT - 7);
  const first: number = 2 / (COUNT - 3);
  const last: number = (COUNT - 5) / (COUNT - 3);
  const sLength: number = window.stations.end - window.stations.start;
  const tLength: number = window.phases.end - window.phases.start;
  const apexS: number = window.stations.start + window.apex.station * sLength;
  const apexT: number = window.phases.start + window.apex.phase * tLength;

  // The window: the footprint grown on each side, stopped at the chart's ends.
  const bounds: IAutoMovieHumanTrunkReliefNet.IStationBounds =
    base.bounds ?? {
      minimum: -Infinity,
      maximum: Infinity,
    };
  const stations: [number, number] = [
    Math.max(bounds.minimum, window.stations.start - grow * sLength),
    Math.min(bounds.maximum, window.stations.end + grow * sLength),
  ];

  // A paired feature's footprint lies on one side of the median plane, the
  // left's between the front and the back midline phases, and its mirror
  // takes the other side, so its window stays on its own side.
  const side: [number, number] =
    window.phases.start >= 0 && window.phases.end <= Math.PI
      ? [0, Math.PI]
      : [-Infinity, Infinity];
  const phases: [number, number] = [
    Math.max(side[0], window.phases.start - grow * tLength),
    Math.min(side[1], window.phases.end + grow * tLength),
  ];
  const sSpan: number = stations[1] - stations[0];
  const tSpan: number = phases[1] - phases[0];

  // The feature drawn toward its apex on a side a bound holds, so the
  // footprint's edge stands on that side's first inner control.
  function draw(
    lo: number,
    hi: number,
    apex: number,
    held: readonly [number, number],
  ): (x: number) => number {
    const innerLow: number = held[0] + first * (held[1] - held[0]);
    const innerHigh: number = held[0] + last * (held[1] - held[0]);
    const below: number =
      (apex - lo) / Math.max(Number.EPSILON, apex - innerLow);
    const above: number =
      (hi - apex) / Math.max(Number.EPSILON, innerHigh - apex);

    return (x: number): number =>
      apex + (x - apex) * (x < apex ? below : above);
  }
  const drawn: (s: number) => number = draw(
    window.stations.start,
    window.stations.end,
    apexS,
    stations,
  );
  const turned: (t: number) => number = draw(
    window.phases.start,
    window.phases.end,
    apexT,
    phases,
  );
  const heights: number[] = [];

  for (let i: number = 0; i < COUNT; i++)
    for (let j: number = 0; j < COUNT; j++) {
      const inner: boolean =
        i >= 3 && i <= COUNT - 4 && j >= 3 && j <= COUNT - 4;
      if (!inner) {
        heights.push(0);
        continue;
      }

      // The base point of this control's place, in the feature's frame; its
      // in-plane coordinates give the height the feature has there.
      const s: number = stations[0] + ((i - 1) / (COUNT - 3)) * sSpan;
      const t: number = phases[0] + ((j - 1) / (COUNT - 3)) * tSpan;
      const [u, v]: [number, number, number] =
        AutoMovieHumanTrunkFeatureFrame.local(
          feature.frame,
          base(drawn(s), turned(t)),
        );
      heights.push(feature.height(u, v));
    }
  const relief: IAutoMovieLoftRelief = {
    name,
    stations: { start: stations[0], end: stations[1] },
    phases: { start: phases[0], end: phases[1] },
    axis: feature.frame.axis,
    rows: COUNT,
    columns: COUNT,
    heights,
  };

  // Scale the net so the evaluated relief reaches the feature's height at the apex.
  const reached: number = AutoMovieEngineLoftRelief.height(
    relief,
    apexS,
    apexT,
  )[0];
  const wanted: number = feature.height(feature.apex[0], feature.apex[1]);
  const gain: number = reached !== 0 ? wanted / reached : 0;
  const scaled: number[] = heights.map((h: number): number => h * gain);

  // A feature either adds volume to its base or carves it, never both: the
  // net's sign is the merge's, held by the shared operators (a bump's height
  // at least zero, a dent's depth at most zero), so the evaluated window, a
  // convex combination of the net, keeps that sign everywhere.
  const adds: boolean = scaled.some((h: number): boolean => h > 0);
  for (const h of scaled) {
    if (adds) AutoMovieHumanSeamUnion.bump(0, h);
    else AutoMovieHumanSeamCarve.dent(0, h);
  }

  return { ...relief, heights: scaled };
}
