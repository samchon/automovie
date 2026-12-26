import type { IAutoMovieHumanError } from "@automovie/interface";

/** Data of its own form, such as a list, which no word stands for. */
export interface IHumanParameterRecord<Optional extends boolean = boolean> {
  readonly type: "record";

  /** Copy and freeze the data, and add an error for each fault in it. */
  readonly read: (
    input: unknown,
    path: string,
    errors: IAutoMovieHumanError[],
  ) => unknown;
  /** A reader that can recover individual rows returns the valid siblings. */
  readonly independent?: boolean;
  readonly optional?: Optional;
}
