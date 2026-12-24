import type { IAutoMovieHumanError } from "@automovie/interface";

/** Closed set of names, or data that says more than a name. */
export interface IHumanParameterVariant<
  T extends string = string,
  Optional extends boolean = boolean,
> {
  readonly type: "variant";
  readonly values: Readonly<Record<T, true>>;

  /** Copy and freeze the data, and add an error for each fault in it. */
  readonly read: (
    input: object,
    path: string,
    errors: IAutoMovieHumanError[],
  ) => unknown;
  readonly optional?: Optional;
}
