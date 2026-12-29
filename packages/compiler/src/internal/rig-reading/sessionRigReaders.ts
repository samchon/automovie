import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IAutoMovieCompilerGenerator } from "../../session";
import type { IPartModelQueries } from "../session/part-model/IPartModelQueries";
import { createPartModelRigReader } from "../session/part-model/createPartModelRigReader";
import type { IDeclarationKey } from "./IDeclarationKey";
import type { IRigReader } from "./IRigReader";
import { RIG_READERS } from "./RIG_READERS";
import { readEnvironmentRig } from "./readEnvironmentRig";
import { readProductRig } from "./readProductRig";

/**
 * Assemble the session's rig-reader map from built-in declaration owners, `"part-model"`,
 * and caller-supplied generators whose declared products include `"rig"`.
 *
 * Generators that do not declare a `"rig"` product are never assumed to be figures;
 * reading them as a rig returns an honest `unsupported` finding.
 */
export function sessionRigReaders(
  generators: readonly IAutoMovieCompilerGenerator[],
  openPartModelQueries: () => IPartModelQueries,
): {
  readonly [Target in IAutoMovieDeclaration["type"]]?: IRigReader<Target>;
} & Readonly<Record<string, IRigReader | undefined>> {
  const table: Record<string, IRigReader | undefined> = Object.create(
    null,
  ) as Record<string, IRigReader | undefined>;

  for (const generator of generators) {
    for (const [target, products] of Object.entries(generator.products)) {
      if (
        Array.isArray(products) &&
        (products as readonly string[]).includes("rig")
      ) {
        table[target] = readProductRig;
      }
    }
  }

  for (const [target, reader] of Object.entries(RIG_READERS)) {
    if (reader !== undefined) table[target] = reader as IRigReader;
  }

  table["part-model"] = createPartModelRigReader(openPartModelQueries) as IRigReader;
  table["environment"] = ((request, key: IDeclarationKey<"environment">) =>
    readEnvironmentRig(request, key, openPartModelQueries)) as IRigReader;
  return table;
}
