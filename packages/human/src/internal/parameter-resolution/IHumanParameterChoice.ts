/** Complete set of accepted labels for one category. */
export interface IHumanParameterChoice<
  T extends string = string,
  Optional extends boolean = boolean,
> {
  readonly type: "choice";
  readonly values: Readonly<Record<T, true>>;
  readonly optional?: Optional;
}
