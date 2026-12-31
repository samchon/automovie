import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IDeclarationRows } from "../records/inputs/IDeclarationRows";
import type { IRegisteredKind } from "./IRegisteredKind";

/** Each owner names all of its fields containing rows with an id. */
export type RegisteredKinds = {
  readonly [Type in IAutoMovieDeclaration["type"]]: IRegisteredKind<Type> & {
    readonly rows: Readonly<Record<
      NamedLists<Extract<IAutoMovieDeclaration, { readonly type: Type }>>,
      IDeclarationRows | null
    >>;
  };
};

/** The fields that hold rows with a name. */
type NamedLists<Declaration> = Declaration extends unknown
  ? { [Field in keyof Declaration]-?: NonNullable<Declaration[Field]> extends readonly (infer Row)[]
      ? Extract<Row, { readonly id: string }> extends never ? never : Field
      : never }[keyof Declaration]
  : never;
