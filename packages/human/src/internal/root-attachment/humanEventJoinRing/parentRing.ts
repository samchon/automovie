import { AutoMovieEngineEnvelope, AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanEventJoinRing, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanEventJoinVector } from "../../../generation/AutoMovieHumanEventJoinVector";

import { TAPER } from "./TAPER";
import { RING } from "./RING";

export function parentRing(
  parent: IAutoMovieLoftChain,
  direction: "down" | "up",
  arcs: IAutoMovieHumanEventJoinRing.ParentRingArcs,
): IAutoMovieHumanEventJoinRing.IRing {
  const last: number = parent.layers.length - 1;
  const sp: number =
    direction === "down" ? parent.layers[0]!.y : parent.layers[last]!.y;
  const ring: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
    parent,
    sp,
    Array.from(
      { length: RING },
      (_: unknown, i: number): number => (2 * Math.PI * i) / RING,
    ),
  );
  const length: number[] = [0];
  for (let i: number = 1; i <= RING; i++)
    length.push(
      length[i - 1]! +
        AutoMovieHumanEventJoinVector.norm(
          AutoMovieHumanEventJoinVector.sub(ring[i % RING]!, ring[i - 1]!),
        ),
    );
  function at(t: number): number {
    const u: number = ((((t / (2 * Math.PI)) % 1) + 1) % 1) * RING;
    const i: number = Math.floor(u);
    return length[i]! + (u - i) * (length[i + 1]! - length[i]!);
  }
  const perimeter: number = length[RING]!;
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();
  const whole: boolean = arcs.some(
    ([a, b]: [number, number]): boolean => b - a >= 2 * Math.PI - 1e-9,
  );
  function weight(t: number): number {
    if (whole) return 1;
    let best: number = 0;
    for (const [a, b] of arcs) {
      const la: number = at(a);
      const span: number = (at(b) - la + perimeter) % perimeter;
      const offset: number = (at(t) - la + perimeter) % perimeter;
      if (offset > span) continue;
      const edge: number = Math.min(offset, span - offset);
      best = Math.max(best, smooth(edge / TAPER));
    }
    return best;
  }
  return { sp, points: ring, length, weight };
}
