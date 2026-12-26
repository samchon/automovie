import type { IAutoMovieHumanError } from "@automovie/interface";

import type { IHumanParameterRule } from "./IHumanParameterRule";

/** A named group of neutral measurements in canonical field order. */
export interface IHumanParameterGroup<
  T = Readonly<Record<string, IHumanParameterRule>>,
  Optional extends boolean = boolean,
> {
  readonly type: "group";
  readonly fields: T;
  /**
   * Check relations among the fields that passed their own grammar.
   *
   * @returns For every contradiction its optional fields, in the order of the group.
   */
  readonly check?: (
    observations: Readonly<Record<string, unknown>>,
    path: string,
    errors: IAutoMovieHumanError[],
  ) => readonly (readonly string[])[];
  readonly optional?: Optional;
  /** An empty selection carries no instruction and has the identity of omission. */
  readonly omitEmpty?: boolean;
}
