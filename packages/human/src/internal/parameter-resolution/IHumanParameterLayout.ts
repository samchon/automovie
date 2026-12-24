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
 * The only unconstrained string in the author type is the garment colour.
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
          : NonNullable<T[K]> extends readonly unknown[]
            ? IHumanParameterRecord
            : string extends keyof NonNullable<T[K]>
            ? IHumanParameterRecord
            : [Extract<T[K], string>] extends [never]
              ? IHumanParameterGroup & {
                  readonly fields: IHumanParameterLayout<NonNullable<T[K]>>;
                }
              : IHumanParameterVariant<Extract<T[K], string>>);
};
