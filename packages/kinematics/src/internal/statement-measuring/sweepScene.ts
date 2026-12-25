import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import { framesOfAsk } from "./framesOfAsk";
import { sweepBodies } from "./sweepBodies";

/** Sweep the bodies of one pose for everything that the prepared statements read of it. */
export function sweepScene(
  { asks, placing, kept, solids, masses }: IMeasuringGround,
  pose: IAutoMovieResolvedPose,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): IMeasuringScene {
  const derivativeBodies: ReadonlySet<number> | null =
    unknowns.length === 0
      ? null
      : new Set(unknowns.map(({ body }) => body));
  const { links, moves } = sweepBodies(
    placing,
    pose,
    [...asks.values()].flat().flatMap(framesOfAsk),
    solids,
    false,
    derivativeBodies,
    masses,
  );
  let width: number = 0;
  const columns: readonly IMeasuringScene.IColumns[] = unknowns.map(
    ({ body, root, coordinates }): IMeasuringScene.IColumns => {
      const freedoms: Int32Array = Int32Array.from([
        ...(root ? [0, 1, 2, 3, 4, 5] : []),
        ...Array.from(coordinates, (one: number): number => 6 + one),
      ]);
      const first: number = width;
      width += freedoms.length;
      return { body, first, freedoms };
    },
  );
  return {
    pose,
    placing: { ...placing, links },
    moves,
    columns,
    width,
    kept,
    solids,
  };
}
