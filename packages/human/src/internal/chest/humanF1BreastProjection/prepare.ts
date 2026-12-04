import { AutoMovieEngineConstructionPortCurve, AutoMovieEngineLoftViewFullSource } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionPortLoop, IAutoMovieHumanF1, IAutoMovieLoftRelief, IAutoMovieLoftViewFullSource, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { IPrepared } from "./IPrepared";
import { window } from "./window";
import { net } from "./net";
import { mirror } from "./mirror";

export function prepare(
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IPrepared {
  const trunk: IAutoMovieViewPart | undefined = originals.get(
    original.body.trunk.name,
  );
  if (trunk === undefined)
    throw new Error(
      "breast projection: f1's original trunk source is absent",
    );
  const reader: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
    trunk,
  );
  // The breast's path runs from its root on the chest wall to its tip.
  const centres: AutoMovieVector3Tuple[] = original.body.breast.centres;
  if (centres.length < 2)
    throw new Error(
      "breast projection: f1's breast path has fewer than two centres",
    );
  const root: AutoMovieVector3Tuple = centres[0]!;
  const tip: AutoMovieVector3Tuple = centres[1]!;
  const a: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(tip, root),
  );
  function height(s: number, t: number): number {
    return AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(
        reader.point(s, t) as AutoMovieVector3Tuple,
        root,
      ),
      a,
    );
  }
  const loop: IAutoMovieConstructionPortLoop = original.roots.breast[0];
  const count: number | undefined = loop.shape?.length;
  if (count === undefined)
    throw new Error(
      "breast projection: f1's breast loop has no column shares",
    );
  const { addresses } = AutoMovieEngineConstructionPortCurve.chart(
    loop,
    count,
  );
  const heights: number[] = addresses.map(
    ([s, t]: [number, number]): number => height(s, t),
  );
  const origin: number = Math.min(...heights);
  const weight: (s: number, t: number) => number = window(loop);
  const left: IAutoMovieLoftRelief = net(
    "trunk.breast.projection",
    loop,
    (s: number, t: number): number => {
      const w: number = weight(s, t);
      return w === 0 ? 0 : w * (height(s, t) - origin);
    },
  );
  left.axis = [a[0], a[1], a[2]];
  // The trunk is bilateral: the mirror's height at phase -t is the +Z side's at t, cast along `a` reflected in the median plane.
  const right: IAutoMovieLoftRelief = mirror(
    left,
    "trunk.breast.projection.twin",
  );
  return {
    origin,
    anchor: heights[0]! - origin,
    nets: [left, right],
  };
}
