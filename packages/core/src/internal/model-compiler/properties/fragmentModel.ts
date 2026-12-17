import type { IAutoMovieCompiledModel } from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import { attemptModel } from "../attemptModel";
import { findModelMember } from "../findModelMember";
import { readModelPart } from "../readModelPart";

/**
 * The declared fragments with the published parts each takes.
 *
 * No part or site leaves with two fragments, as
 * `Asset::ensureExactSupportCoverage` of NVIDIA Blast `f87feb8a73`
 * (`blast/source/sdk/lowlevel/NvBlastAsset.cpp`) admits one support chunk for
 * each leaf. Unlike there, the parts no fragment takes stay together.
 */
export function fragmentModel(
  context: IModelContext,
): IAutoMovieCompiledModel.IFragment[] {
  const fragments: IAutoMovieCompiledModel.IFragment[] = [];
  const ids: Set<string> = new Set();
  const owners: Map<string, string> = new Map();
  const holders: Map<string, string> = new Map();
  for (const fragment of context.declaration.fragments ?? [])
    attemptModel(context, "parameter", fragment.id, fragment, (): void => {
      if (ids.has(fragment.id))
        throw new Error(`two fragments are named "${fragment.id}"`);
      ids.add(fragment.id);
      if (fragment.parts.length === 0) throw new Error("it takes no part");
      const parts: string[] = fragment.parts.flatMap(
        (name: string): readonly string[] => readModelPart(context, name).ids,
      );
      claim(owners, parts, fragment.id);
      const sites: readonly string[] = fragment.sites ?? [];
      for (const site of sites) checkSite(context, site);
      claim(holders, sites, fragment.id);
      fragments.push({
        id: fragment.id,
        parts,
        ...(sites.length === 0 ? {} : { affordances: [...sites] }),
      });
    });
  return fragments;
}

function claim(
  table: Map<string, string>,
  names: readonly string[],
  fragment: string,
): void {
  for (const name of names) {
    const owner: string | undefined = table.get(name);
    if (owner !== undefined)
      throw new Error(`"${name}" already leaves with "${owner}"`);
    table.set(name, fragment);
  }
}

function checkSite(context: IModelContext, site: string): void {
  if (context.contacts.has(site)) return;
  const { member, inner } = findModelMember(context, site);
  if (
    member.form!.nested?.model.affordances.some(({ id }) => id === inner) !==
    true
  )
    throw new Error(`no joint or site is named "${site}"`);
}
