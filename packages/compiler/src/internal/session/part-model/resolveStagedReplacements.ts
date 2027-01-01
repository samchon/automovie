import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { scopedDeclarationKey } from "../../records/scopedDeclarationKey";
import type { IDeclarationKey } from "../../rig-reading/IDeclarationKey";
import type { IGroundPlacement } from "../../rig-reading/IGroundPlacement";
import { prepareReplacementPaths } from "./prepareReplacementPaths";

type Replacement = IAutoMovieStagingBody.IPlacement;
interface IGround {
  readonly body: string;
  /** Null marks an address with several occurrences. */
  find(replacement: Replacement, address: string): IGroundPlacement | null | undefined;
}

/**
 * Prepare replacement bodies for the initial staging solve and let the
 * environment-axis pass resolve every claim against the active layouts at
 * takeover. Base ambiguity or absence is not decided here: a timed layout can
 * add, remove or disambiguate the same address.
 */
export function resolveStagedReplacements(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  owners: readonly IAutoMovieCompilerOwner[],
  placements: (context: IAutoMovieCompilerQueryContext, key: IDeclarationKey<"environment">) =>
    readonly IGroundPlacement[],
  accepted: IAutoMovieStagedMotion.IReplacement[],
): IAutoMovieStaging {
  const grounds: IGround[] = [];
  const byDeclaration = new Map<string, IGround["find"]>();
  let bodies: IAutoMovieStagingBody[] | undefined;
  const seen = new Set<string>();
  for (const [index, body] of staging.bodies.entries()) {
    // Admission keeps only the first declaration of a body id.
    if (seen.has(body.id)) {
      if (body.replaces) {
        const { replaces: _ignored, ...rest } = body;
        (bodies ??= [...staging.bodies])[index] = rest;
      }
      continue;
    }
    seen.add(body.id);
    const { rig } = body;
    if (rig.type !== "reference" || rig.target !== "environment") continue;
    const { id } = rig;
    let scope = rig.scope;
    if (scope === undefined) {
      scope = [...owners, { type: "staging", id: staging.id }];
      while (scope.length && !context.member("environment", id, scope))
        scope = scope.slice(0, -1);
      if (scope.length)
        (bodies ??= [...staging.bodies])[index] = { ...body, rig: { ...rig, scope } };
      else scope = undefined;
    }
    // Keep both bodies in the ambiguity check even when they share every placement.
    const declaration = scopedDeclarationKey(id, scope ?? []);
    const prior = byDeclaration.get(declaration);
    if (prior) {
      grounds.push({ body: body.id, find: prior });
      continue;
    }
    const rows = placements(context, { target: "environment", id, ...(scope !== undefined && { scope }) });
    const byAddress = new Map<string, IGroundPlacement | null>();
    for (const row of rows) {
      const address = JSON.stringify([row.path, row.iterations]);
      byAddress.set(address, byAddress.has(address) ? null : row);
    }
    let expand: ReturnType<typeof prepareReplacementPaths> | undefined;
    function find(replacement: Replacement, address: string): IGroundPlacement | null | undefined {
      const { path, iterations } = replacement;
      // Film tries the expanded address first and retains literal path segments.
      if (iterations.length) {
        expand ??= prepareReplacementPaths(
          context.member("environment", id, scope)?.field("space")?.value,
        );
        const expanded = expand(replacement);
        if (expanded !== path) {
          const row = byAddress.get(JSON.stringify([expanded, iterations]));
          if (row !== undefined) return row;
        }
      }
      return byAddress.get(address);
    }
    byDeclaration.set(declaration, find);
    grounds.push({ body: body.id, find });
  }

  for (const [index, body] of (bodies ?? staging.bodies).entries()) {
    const { replaces } = body;
    if (!replaces) continue;
    const address = JSON.stringify([replaces.path, replaces.iterations]);
    let found: IGroundPlacement | undefined;
    let owner: string | undefined;
    let ambiguous: boolean = false;
    for (const ground of grounds) {
      const match = ground.find(replaces, address);
      if (match === undefined) continue;
      if (match === null || found) {
        ambiguous = true;
        break;
      }
      found = match;
      owner = ground.body;
    }
    const uniqueFound = found !== undefined && owner !== undefined && !ambiguous
      ? { found, owner }
      : undefined;
    const expanded = uniqueFound !== undefined && (uniqueFound.found.path.length !== replaces.path.length ||
      uniqueFound.found.path.some((segment, i) => segment !== replaces.path[i]));
    accepted.push({
      body: body.id,
      ground: uniqueFound !== undefined ? uniqueFound.owner : grounds[0]?.body ?? "",
      path: uniqueFound !== undefined ? uniqueFound.found.path : replaces.path,
      iterations: uniqueFound !== undefined ? uniqueFound.found.iterations : replaces.iterations,
    });
    if (body.start && uniqueFound !== undefined && !expanded) continue;
    (bodies ??= [...staging.bodies])[index] = {
      ...body,
      replaces: {
        ...replaces,
        ...(uniqueFound !== undefined
          ? { path: uniqueFound.found.path, iterations: uniqueFound.found.iterations }
          : {}),
      },
      start: body.start ?? {
        in: { type: "world" },
        place: uniqueFound !== undefined ? uniqueFound.found.frame : {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    };
  }
  return bodies ? { ...staging, bodies } : staging;
}
