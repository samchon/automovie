import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IQuery {
  readonly name: string;
  readonly keying: "content" | "occurrence";
  readonly definition: object;
  readonly opaque?: boolean;
  execute(
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerRegistry.IKey<unknown>,
  ): IAutoMovieResult<unknown, IAutoMovieCompilerRegistry.IRelative<string>, null>;
  allocations?(value: unknown, retain: (owner: object, bytes: number) => void): void;
}
