import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { readLevelNumbers } from "./readLevelNumbers";
import { tellMass } from "./tellMass";

/**
 * Name the axles of unknown strength that a movement asks for a force.
 *
 * Such an axle was taken to pass on whatever the movement needs. The greatest force tells the
 * author what the drive or the brake would have to give.
 *
 * @param fall Size of the acceleration of free fall, metres per second squared.
 */
export function tellUnknownAxles(
  { phases }: Pick<AutoMovieKinematicsMassMovement.IGroup, "phases">,
  { masses }: Pick<AutoMovieKinematicsMassMovement.IMovement, "masses">,
  fall: number,
): readonly StagedFinding[] {
  return phases.flatMap(({ phase, mass, contacts }) => contacts.flatMap((
    { at: { relation }, passes },
  ): readonly StagedFinding[] => {
    if (!passes || passes.least || passes.most) return [];
    const { along } = passes;
    let greatest: number = 0;
    for (const record of masses) {
      if (record.phase !== phase) continue;
      const { start, end } = record.interval;
      for (const load of record.loads) {
        if (load.relation !== relation) continue;
        const [x, y, z] = [0, 6, 12].map((first) => Array.from(load.force.subarray(first, first + 6)));
        for (const second of [start, end]) {
          const way: Float64Array = new Float64Array(3);
          Cubic.readStagedCurve(along, second, second < end ? "right" : "left", way);
          const force: Vector = readLevelNumbers({ x: x!, y: y!, z: z! }, record.rate, second - start);
          greatest = Math.max(greatest, Math.abs(V.dot(force, { x: way[0]!, y: way[1]!, z: way[2]! })));
        }
      }
    }
    if (!(greatest > ASKED * mass * fall)) return [];
    const said: string = String(Number(greatest.toPrecision(3)));
    return [tellMass(
      "missing", greatest, "The strength of the axle, or a turn that is stated",
      `Nothing states what turns the round side of relation ${relation} in phase ${phase}, nor how strong its axle is. It was taken to pass on up to ${said} N along the ground.`,
      "State the turn of the axle by a base, a path, keys, a goal or a lock, or state its `strength`, 0 for one that turns freely.",
    )];
  }));
}

/** Part of the weight below which a force asks nothing of an axle, as its bounds are written. */
const ASKED: number = 1e-3;
