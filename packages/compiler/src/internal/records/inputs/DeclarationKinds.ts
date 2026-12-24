import type { IDeclarationKind } from "./IDeclarationKind";

/** Every kind of declaration that a session takes, by its type. */
export type DeclarationKinds = ReadonlyMap<string, IDeclarationKind>;
