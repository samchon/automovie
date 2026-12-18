import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { OBSTACLE_PRODUCERS } from "./OBSTACLE_PRODUCERS";
import { TIE_SIZES } from "./TIE_SIZES";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

/** Read a saved obstacle recipe and call the corresponding fixed producer. */
export function createObstacleArchetype(
  params: AutoMovieArchetypeObstacle.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeObstacle.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const kind: AutoMovieArchetypeObstacle.Kind = params.kind;
  if (!Object.hasOwn(OBSTACLE_PRODUCERS, kind))
    return refuseArchetypeVariant("obstacle", "kind", kind, OBSTACLE_PRODUCERS);

  // A producer draws only its own dimensions, so another kind's is refused here.
  // A crosstie's sizes come from its read section and length, not from bands.
  const own: string[] = [
    ...Object.keys(OBSTACLE_BANDS[kind]),
    ...(kind === "crosstie"
      ? [
          ...Object.keys(TIE_SIZES.section.crosstie!["7x9in"]),
          ...Object.keys(TIE_SIZES.length.crosstie!["8ft"]),
        ]
      : []),
  ];
  const foreign = (
    Object.keys(fixtureDrawObstacle) as AutoMovieArchetypeObstacle.Dimension[]
  ).filter((axis) => params[axis] !== undefined && !own.includes(axis));
  if (foreign.length !== 0)
    return refusedArchetypeConstruction(
      foreign.map((axis) =>
        createArchetypeError({
          kind: "parameter",
          archetype: "obstacle",
          axis,
          value: params[axis]!,
          feasible: { kind: "alternatives", values: own },
          reason: `${axis} is not a dimension of this variant`,
          fix: `leave ${axis} out, or choose the variant that has it`,
        }),
      ),
    );
  return OBSTACLE_PRODUCERS[kind](params, seed);
}
