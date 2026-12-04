import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

/*
 * Where a quadruped changes gait with its speed: each gait is changed into from
 * the one below at the change point its species' rule
 * (`IAutoMovieGaitTable.IChange`) gives, worked from the animal's own
 * dimensions, and past each point by the species' gap that keeps the gait from
 * flickering. A stated speed is an inclusive boundary; the other rules keep a
 * strict upward boundary.
 */
export namespace QuadrupedChange {
  /*
   * The speed at which an animal changes between two neighbouring gaits.
   * Parameter species: The species.
   * Parameter low: The slower gait.
   * Parameter high: The faster gait, the next in the species' order.
   * Parameter dimensions: The animal's dimensions: its withers height and mass are
   * read.
   * Parameter hip: The animal's hip joint's height above the ground at rest,
   * metres, the leg's length a Froude number is taken on.
   * Returns: The change point, metres per second.
   */
  export function point(
    species: AutoMovieArchetypeQuadruped.ISpecies,
    low: AutoMovieArchetypeQuadrupedGait.Gait,
    high: AutoMovieArchetypeQuadrupedGait.Gait,
    dimensions: Readonly<
      Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
    >,
    hip: number,
  ): number {
    // Every gait but the slowest states how it is changed into.
    const rule: IAutoMovieGaitTable.IChange =
      AutoMovieArchetypeQuadrupedGait.of(species, high).change!;
    if (rule.type === "froude")
      return Math.sqrt(rule.froude * AutoMovieEngineGravity.STANDARD * hip);
    if (rule.type === "mass")
      return rule.speed * (dimensions.mass! / rule.mass) ** rule.exponent;
    if (rule.type === "speed")
      return (
        rule.speed *
        AutoMovieArchetypeQuadrupedGait.scale(
          species,
          dimensions.withersHeight!,
        )
      );
    const a: { minimum: number; maximum: number } =
      AutoMovieArchetypeQuadrupedGait.range(
        species,
        low,
        dimensions.withersHeight!,
      );
    const b: { minimum: number; maximum: number } =
      AutoMovieArchetypeQuadrupedGait.range(
        species,
        high,
        dimensions.withersHeight!,
      );
    return (
      (Math.max(a.minimum, b.minimum) + Math.min(a.maximum, b.maximum)) / 2
    );
  }

  /*
   * The gait a speed calls for: up at a declared speed boundary plus
   * hysteresis, strictly past other rule boundaries, and down strictly below a
   * boundary minus hysteresis. With zero hysteresis the exact speed boundary
   * belongs to the faster gait independently of the starting gait.
   * Parameter species: The species.
   * Parameter speed: The speed, metres per second.
   * Parameter from: The gait the animal is in.
   * Parameter dimensions: The animal's dimensions.
   * Parameter hip: The animal's hip joint's height at rest, metres.
   * Returns: The gait.
   */
  export function called(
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
      AutoMovieArchetypeQuadrupedGait.scale(species, dimensions.withersHeight!);
    let k: number = order.indexOf(from);
    while (k < order.length - 1) {
      const higher: AutoMovieArchetypeQuadrupedGait.Gait = order[k + 1]!;
      const boundary: number =
        point(species, order[k]!, higher, dimensions, hip) + gap;
      const inclusive: boolean =
        AutoMovieArchetypeQuadrupedGait.of(species, higher).change!.type ===
        "speed";
      if (inclusive ? speed < boundary : speed <= boundary) break;
      k++;
    }
    while (
      k > 0 &&
      speed < point(species, order[k - 1]!, order[k]!, dimensions, hip) - gap
    )
      k--;
    return order[k]!;
  }
}
