import type {
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
} from "@automovie/interface";

/**
 * Which declaration is read: its type, its id and the declarations that hold it.
 *
 * Every rig is recorded under it. The place from which a declaration is named is not part
 * of it.
 */
export type IDeclarationKey<
  Target extends IAutoMovieDeclaration["type"] = IAutoMovieDeclaration["type"],
> = Pick<IAutoMovieCompilerSelection<Target>, "target" | "id" | "scope">;
