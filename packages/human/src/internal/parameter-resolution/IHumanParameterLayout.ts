import type { IAutoMovieColor } from "@automovie/interface";

import type { IHumanParameterChoice } from "./IHumanParameterChoice";
import type { IHumanParameterColor } from "./IHumanParameterColor";
import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterMeasure } from "./IHumanParameterMeasure";
import type { IHumanParameterRange } from "./IHumanParameterRange";
import type { IHumanParameterRecord } from "./IHumanParameterRecord";
import type { IHumanParameterVariant } from "./IHumanParameterVariant";

/**
 * Require every author field, optional flag and category in the grammar.
 *
 * Each factory selection has its own protocol for the revision and arguments.
 * Linear colours read their nullable alpha and hex label as a single record.
 * Other unconstrained strings in the grammar are garment colours.
 */
export type IHumanParameterLayout<T> = {
  readonly [K in keyof T]-?: (undefined extends T[K]
    ? { readonly optional: true }
    : { readonly optional?: false }) &
    (NonNullable<T[K]> extends number
      ? IHumanParameterRange | IHumanParameterMeasure
      : string extends T[K]
        ? IHumanParameterColor
        : NonNullable<T[K]> extends string
          ? IHumanParameterChoice<NonNullable<T[K]>>
          : NonNullable<T[K]> extends IAutoMovieColor | readonly unknown[] | { readonly factory: string; readonly revision: string }
            ? IHumanParameterRecord
            : string extends keyof NonNullable<T[K]>
            ? IHumanParameterRecord
            : [Extract<T[K], string>] extends [never]
              ? IHumanParameterGroup & {
                  readonly fields: IHumanParameterLayout<NonNullable<T[K]>>;
                }
              : IHumanParameterVariant<Extract<T[K], string>>);
};
