import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
  IAutoMovieModelSource,
} from "@automovie/interface";

/**
 * The limit a sport's rule sets on a measurement, both ends of it allowed. An
 * author states any value within it, and none is ever drawn from it.
 *
 * @param unit The measurement's unit.
 * @param minimum The rule's least value, or `null` where it states none.
 * @param maximum The rule's greatest value, or `null` where it states none.
 * @param source The rule.
 */
export function ruleLimit<D extends string>(
  unit: AutoMovieModelUnit,
  minimum: number | null,
  maximum: number | null,
  source: string | IAutoMovieModelSource,
): IAutoMovieModelLimit<D> {
  return { required: true, minimum, maximum, unit, source };
}
