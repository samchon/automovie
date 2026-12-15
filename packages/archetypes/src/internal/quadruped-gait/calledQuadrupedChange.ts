import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { ofQuadrupedGaitArchetype } from "./ofQuadrupedGaitArchetype";
import { pointQuadrupedChange } from "./pointQuadrupedChange";
import { scaleQuadrupedGaitArchetype } from "./scaleQuadrupedGaitArchetype";

/**
 * The gait a speed calls for: up at a declared speed boundary plus
 * hysteresis, strictly past other rule boundaries, and down strictly below a
 * boundary minus hysteresis. With zero hysteresis the exact speed boundary
 * belongs to the faster gait independently of the starting gait.
 * @param species The species.
 * @param speed The speed, metres per second.
 * @param from The gait the animal is in.
 * @param dimensions The animal's dimensions.
 * @param hip The animal's hip joint's height at rest, metres.
 * @returns The gait.
 */
export function calledQuadrupedChange(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  speed: number,
  from: AutoMovieArchetypeQuadrupedGait.Gait,
  dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
  >,
  hip: number,
): AutoMovieArchetypeQuadrupedGait.Gait {
  const order: readonly AutoMovieArchetypeQuadrupedGait.Gait[] =
    species.table.order;
  const gap: number =
    species.table.hysteresis *
    scaleQuadrupedGaitArchetype(species, dimensions.withersHeight!);
  let k: number = order.indexOf(from);
  while (k < order.length - 1) {
    const higher: AutoMovieArchetypeQuadrupedGait.Gait = order[k + 1]!;
    const boundary: number =
      pointQuadrupedChange(species, order[k]!, higher, dimensions, hip) + gap;
    const inclusive: boolean =
      ofQuadrupedGaitArchetype(species, higher).change!.type === "speed";
    if (inclusive ? speed < boundary : speed <= boundary) break;
    k++;
  }
  while (
    k > 0 &&
    speed < pointQuadrupedChange(species, order[k - 1]!, order[k]!, dimensions, hip) - gap
  )
    k--;
  return order[k]!;
}
