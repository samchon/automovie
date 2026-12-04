import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeQuadruped } from "../../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeEquineFoal } from "../../../animals/AutoMovieArchetypeEquineFoal";

/** A foal's ride following a mare. */
export function followEquineFoalArchetype<Id extends string, D extends string>(
  foal: AutoMovieArchetype<Id, D | AutoMovieArchetypeQuadrupedBody.Dimension>,
  mare: AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  keep: AutoMovieArchetypeEquineFoal.IFollow,
): AutoMovieArchetypeRide.IRide<
  Id,
  D | AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const sign: number = keep.side === "left" ? 1 : -1;
  const samples: AutoMovieArchetypeTrajectory.ISample[] = [];
  for (let k: number = 0; k * STEP <= mare.duration + 1e-9; k++) {
    const time: number = Math.min(mare.duration, k * STEP);
    const at: IAutoMovieTransform = mare.at(time).placement;
    const point: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(at, {
      x: sign * keep.out,
      y: 0,
      z: -keep.back,
    });
    samples.push({ time, x: point.x, z: point.z });
  }
  return AutoMovieArchetypeQuadruped.ride(
    foal,
    AutoMovieArchetypeTrajectory.timed(foal.archetype, samples),
  );
}

/*
 * How often the mare's path is read for a following foal's trajectory, seconds:
 * authored.
 */
const STEP: number = 0.25;
