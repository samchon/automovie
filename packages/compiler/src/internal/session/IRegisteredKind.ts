import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IAutoMovieCompilerGenerator } from "../../session";
import type { IDeclarationKind } from "../records/inputs/IDeclarationKind";
import type { IPartModelQueries } from "./part-model/IPartModelQueries";

/** The declaration schema is needed at admission. Bind its readers only when staging starts. */
export interface IRegisteredKind<Target extends IAutoMovieDeclaration["type"] = IAutoMovieDeclaration["type"]>
  extends IDeclarationKind {
  readonly bind?: (openParts: () => IPartModelQueries) => IAutoMovieCompilerGenerator.IStaging<Target>;
}
