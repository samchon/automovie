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
import type { IRigFinding } from "../../rig-reading/IRigFinding";
import { rigFinding } from "../../rig-reading/rigFinding";
import { prepareReplacementPaths } from "./prepareReplacementPaths";

type Replacement = IAutoMovieStagingBody.IPlacement;
const provisionalByAccepted = new WeakMap<
  readonly IAutoMovieStagedMotion.IReplacement[],
  ReadonlySet<string>
>();

/** Whether a base-missing claim was accepted provisionally for active-state resolution. */
export function isProvisionalReplacement(
  accepted: readonly IAutoMovieStagedMotion.IReplacement[],
  body: string,
): boolean {
  return provisionalByAccepted.get(accepted)?.has(body) === true;
}
interface IGround {
  readonly body: string;
  /** Null marks an address with several occurrences. */
  find(replacement: Replacement, address: string): IGroundPlacement | null | undefined;
}

/**
 * Bind a body's start, obstacle mask and release to one ground occurrence.
 *
 * The rig reader reports each environment's findings at its own body. These
 * findings belong to the bodies that ask to take the place of an occurrence.
 */
export function resolveStagedReplacements(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  owners: readonly IAutoMovieCompilerOwner[],
  placements: (context: IAutoMovieCompilerQueryContext, key: IDeclarationKey<"environment">) =>
    readonly IGroundPlacement[],
  accepted: IAutoMovieStagedMotion.IReplacement[],
  errors: IRigFinding[],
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

  const claimed: Map<string, string> = new Map();
  const provisional: Set<string> = new Set();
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
    const expanded = found && (found.path.length !== replaces.path.length ||
      found.path.some((segment, i) => segment !== replaces.path[i]));
    const key: string = found && expanded ? JSON.stringify([found.path, found.iterations]) : address;
    const other: string | undefined = claimed.get(key);
    const missing = !found || owner === undefined;
    if (ambiguous || other !== undefined || (missing && grounds.length === 0)) {
      errors.push(rigFinding({
        kind: ambiguous ? "ambiguous" : other !== undefined ? "conflict" : "reference",
        segments: ["bodies", index, "replaces", "path"],
        value: key,
        expected: "One body for a unique placement of a named environment",
        reason: ambiguous ? "Several placements match this address among the named grounds." :
          other !== undefined ? `The body "${other}" already replaces this placement.` :
            "No ground body has this placement.",
        fix: "Name one environment containing the placement and give its path and repeat selections to one body.",
      }));
      const { replaces: _ignored, ...rest } = body;
      (bodies ??= [...staging.bodies])[index] = rest;
      continue;
    }
    if (missing) {
      // A conditional placement can exist only in a non-base state. Keep the
      // claim provisional until the active layout at takeover resolves it.
      claimed.set(address, body.id);
      provisional.add(body.id);
      accepted.push({
        body: body.id,
        ground: grounds[0]!.body,
        path: replaces.path,
        iterations: replaces.iterations,
      });
      (bodies ??= [...staging.bodies])[index] = {
        ...body,
        start: body.start ?? {
          in: { type: "world" },
          place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      };
      continue;
    }
    if (!found || owner === undefined) continue;
    claimed.set(key, body.id);
    accepted.push({ body: body.id, ground: owner, path: found.path, iterations: found.iterations });
    if (body.start && !expanded) continue;
    (bodies ??= [...staging.bodies])[index] = {
      ...body,
      replaces: { ...replaces, path: found.path },
      start: body.start ?? { in: { type: "world" }, place: found.frame },
    };
  }
  if (provisional.size > 0) provisionalByAccepted.set(accepted, provisional);
  return bodies ? { ...staging, bodies } : staging;
}
