import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelEquation,
  IAutoMovieModelFigures,
  IAutoMovieModelFit,
  IAutoMovieModelLimit,
  IAutoMovieModelRelation,
  IAutoMovieModelSource,
  IAutoMovieModelUnknown,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { declareDraw } from "../../internal/primitives/draw/declareDraw";
import { declareDrawAcross } from "../../internal/primitives/draw/declareDrawAcross";
import { declareDrawBand } from "../../internal/primitives/draw/declareDrawBand";
import { declareDrawChoice } from "../../internal/primitives/draw/declareDrawChoice";
import { declareDrawClause } from "../../internal/primitives/draw/declareDrawClause";
import { declareDrawConstraint } from "../../internal/primitives/draw/declareDrawConstraint";
import { declareDrawEquation } from "../../internal/primitives/draw/declareDrawEquation";
import { declareDrawFit } from "../../internal/primitives/draw/declareDrawFit";
import { declareDrawLimitAngle } from "../../internal/primitives/draw/declareDrawLimitAngle";
import { declareDrawLimitCount } from "../../internal/primitives/draw/declareDrawLimitCount";
import { declareDrawLimitPositive } from "../../internal/primitives/draw/declareDrawLimitPositive";
import { declareDrawLimitRange } from "../../internal/primitives/draw/declareDrawLimitRange";
import { declareDrawRelation } from "../../internal/primitives/draw/declareDrawRelation";
import { declareDrawUnknown } from "../../internal/primitives/draw/declareDrawUnknown";
import { declareDrawValue } from "../../internal/primitives/draw/declareDrawValue";

/** Draw declarations, bounds, choices, equations, relations, fits and limits. */
export namespace AutoMovieArchetypeDraw {
  type Measure = IAutoMovieModelDeclaration.IExpression<never>;
  type Fit = IAutoMovieModelDeclaration.IBind<IAutoMovieModelFit.IDeclared, string>;

  /** State one effective draw declaration. */
  export function draw<
    Dimension extends string = string,
    Choices extends object = Record<string, string>,
  >(input: IAutoMovieModelDraw<Dimension, Choices>): IAutoMovieModelDraw<Dimension, Choices> {
    return declareDraw(input);
  }

  /** State a published inclusive band of one dimension. */
  export function band<
    Minimum extends Measure,
    Maximum extends Measure,
  >(
    unit: AutoMovieModelUnit,
    minimum: Minimum,
    maximum: Maximum,
    source: IAutoMovieModelSource,
    options?: Pick<IAutoMovieModelBand, "whole">,
  ): IAutoMovieModelBand<Minimum | Maximum> {
    return declareDrawBand(unit, minimum, maximum, source, options);
  }

  /** State the one published size of a construction. */
  export function value(
    unit: AutoMovieModelUnit,
    value: number,
    source: IAutoMovieModelSource,
    options?: Pick<IAutoMovieModelValue, "whole">,
  ): IAutoMovieModelValue {
    return declareDrawValue(unit, value, source, options);
  }

  /** Span observed figures of one dimension and any stated enclosing bounds. */
  export function across<Dimension extends string>(
    rows: IAutoMovieModelFigures<Dimension>["rows"],
    dimension: Dimension,
    source: IAutoMovieModelSource,
    fixed?: Pick<IAutoMovieModelFigures<Dimension>, "least" | "most">,
  ): IAutoMovieModelFigures<Dimension> {
    return declareDrawAcross(rows, dimension, source, fixed);
  }

  /** State one discrete choice axis and its options. */
  export function choice<Dimension extends string = string, Name extends string = string>(
    input: IAutoMovieModelChoice<Dimension, Name>,
  ): IAutoMovieModelChoice<Dimension, Name> {
    return declareDrawChoice(input);
  }

  /** State one conditionally enabled group of draw measures. */
  export function clause<Dimension extends string = string>(
    input: IAutoMovieModelDraw.IClause<Dimension>,
  ): IAutoMovieModelDraw.IClause<Dimension> {
    return declareDrawClause(input);
  }

  /** State one linear row coupling draw dimensions. */
  export function constraint<Dimension extends string = string>(
    input: IAutoMovieModelConstraint<Dimension>,
  ): IAutoMovieModelConstraint<Dimension> {
    return declareDrawConstraint(input);
  }

  /** State one measure the model finds from its equations. */
  export function unknown(input: IAutoMovieModelUnknown): IAutoMovieModelUnknown {
    return declareDrawUnknown(input);
  }

  /** State one geometric equation that fixes the declared unknowns. */
  export function equation(input: IAutoMovieModelEquation): IAutoMovieModelEquation {
    return declareDrawEquation(input);
  }

  /** State one posed spatial relation between model things. */
  export function relation<Id extends string = string>(
    input: IAutoMovieModelRelation<Id>,
  ): IAutoMovieModelRelation<Id> {
    return declareDrawRelation(input);
  }

  /** State one permitted part overlap at rest or along joints. */
  export function fit(input: Fit): Fit {
    return declareDrawFit(input);
  }

  /** Require a measurement above zero in the stated unit. */
  export function limitPositive<Dimension extends string = never>(
    unit: AutoMovieModelUnit,
    reason: string | IAutoMovieModelSource,
  ): IAutoMovieModelLimit<Dimension> {
    return declareDrawLimitPositive(unit, reason);
  }

  /** Require a whole count without a unit, including both stated bounds. */
  export function limitCount<Dimension extends string = never>(
    least: number,
    reason: string,
    most?: number,
  ): IAutoMovieModelLimit<Dimension> {
    return declareDrawLimitCount(least, reason, most);
  }

  /** Require an angle in degrees, including both ends of its range. */
  export function limitAngle<Dimension extends string = never>(
    minimum: number,
    maximum: number,
    reason: string,
  ): IAutoMovieModelLimit<Dimension> {
    return declareDrawLimitAngle(minimum, maximum, reason);
  }

  /** State one general bounded limit with optional openness, whole-count and required rules. */
  export function limitRange<Dimension extends string = never>(
    unit: AutoMovieModelUnit,
    minimum: IAutoMovieModelLimit<Dimension>["minimum"],
    maximum: IAutoMovieModelLimit<Dimension>["maximum"],
    reason: string | IAutoMovieModelSource,
    options?: Pick<IAutoMovieModelLimit<Dimension>, "open" | "whole" | "required">,
  ): IAutoMovieModelLimit<Dimension> {
    return declareDrawLimitRange(unit, minimum, maximum, reason, options);
  }
}
