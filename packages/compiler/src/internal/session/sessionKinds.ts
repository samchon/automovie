import type { IAutoMovieCompilerGenerator } from "../../session";
import type { DeclarationKinds } from "../records/inputs/DeclarationKinds";
import type { IDeclarationKind } from "../records/inputs/IDeclarationKind";
import { DECLARATION_KINDS } from "./DECLARATION_KINDS";

/** The kinds of declaration of the compiler, and those that the generators of a session add. */
export function sessionKinds(
  generators: readonly IAutoMovieCompilerGenerator[],
): DeclarationKinds {
  if (generators.length === 0) return DECLARATION_KINDS;
  return new Map<string, IDeclarationKind>([
    ...generators.flatMap(({ products, rows, durability }) =>
      Object.keys(products).map((type) => [
        type,
        {
          rows: rows !== undefined && Object.hasOwn(rows, type) ? rows[type]! : {},
          ...(durability !== undefined && Object.hasOwn(durability, type) && durability[type] !== undefined
            ? { durability: durability[type] }
            : {}),
        },
      ] as const)),
    ...DECLARATION_KINDS,
  ]);
}
