import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { authoredLimit } from "./authoredLimit";
import { quotient } from "./quotient";
import { quantity } from "./quantity";
import { scaled } from "./scaled";

/**
 * The width across a round thing and the length once round it.
 *
 * A rule or a maker measures one of the two, and an author may state either. The
 * compiler finds the other one, so no declaration divides by pi beforehand.
 *
 * @param across The dimension across.
 * @param girth The dimension once round.
 * @param units The family's units.
 * @param stated The author's values. Two that are not of one circle are reported.
 * @param published The published range or bound of either dimension; without one
 *   the author states a size.
 */
export function roundSize<D extends string>(
  across: D,
  girth: D,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  stated: Readonly<Partial<Record<D, number | undefined>>>,
  published: {
    readonly bands?: Readonly<Partial<Record<D, IAutoMovieModelBand | IAutoMovieModelValue>>>;
    readonly limits?: Readonly<Partial<Record<D, IAutoMovieModelLimit<D>>>>;
  } = {},
): IRoundSize<D> {
  const ruled: D =
    published.bands?.[girth] !== undefined ||
    published.limits?.[girth] !== undefined
      ? girth
      : across;
  const other: D = ruled === girth ? across : girth;
  const given: D =
    stated[other] !== undefined && stated[ruled] === undefined ? other : ruled;
  const size: IRoundSize<D> = {
    bands: {},
    limits: {},
    laws: {},
    constraints: [],
    across: {},
  };
  size.across[given] = given === across ? 1 : quotient<never>(1, Math.PI);
  if (given === across) size.laws[girth] = scaled(Math.PI, quantity<D>(across));
  else
    size.laws[across] = {
      operator: "/",
      left: quantity<D>(girth),
      right: Math.PI,
    };
  const band: IAutoMovieModelBand | IAutoMovieModelValue | undefined = published.bands?.[ruled];
  const limit: IAutoMovieModelLimit<D> | undefined = published.limits?.[ruled];
  if (given === ruled && band !== undefined) size.bands[given] = band;
  else if (given === ruled && limit !== undefined) size.limits[given] = limit;
  else
    size.limits[given] = authoredLimit(
      units[given],
      `The object has a ${given}.`,
    );
  // One published size is no rule for what an author states in its place.
  const rule = band === undefined ? limit : "value" in band ? undefined : band;
  if (given !== ruled && rule !== undefined)
    size.constraints.push({
      terms: { [given]: given === across ? Math.PI : quotient<never>(1, Math.PI) } as IAutoMovieModelConstraint<D>["terms"],
      ...(typeof rule.minimum === "number" ? { minimum: rule.minimum } : {}),
      ...(typeof rule.maximum === "number" ? { maximum: rule.maximum } : {}),
      reason: rule.source,
    });
  if (stated[across] !== undefined && stated[girth] !== undefined)
    size.constraints.push({
      terms: { [across]: Math.PI, [girth]: -1 } as Partial<Record<D, number>>,
      minimum: 0,
      maximum: 0,
      reason: "The width across and the length once round are of one circle.",
    });
  return size;
}

/** What a draw or one of its options takes from `roundSize`. */
interface IRoundSize<D extends string> {
  /** The published range of the size that is drawn. */
  bands: Partial<Record<D, IAutoMovieModelBand | IAutoMovieModelValue>>;

  /** The bounds of the size that its author states. */
  limits: Partial<Record<D, IAutoMovieModelLimit<D>>>;

  /** The other size, which follows from the first. */
  laws: Partial<Record<D, IAutoMovieModelDeclaration.IArithmetic<D>>>;

  /** The published range, where the author states the size it does not name. */
  constraints: IAutoMovieModelConstraint<D>[];

  /** The width across in a constraint's terms, by the size that is given. */
  across: Partial<Record<D, IAutoMovieModelDeclaration.IExpression<never>>>;
}
