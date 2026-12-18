import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "../../affordance-admission/ARTICULATION_KINDS";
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
      if (fragment.parts.length === 0) throw new Error("it takes no part");
      const sites: readonly string[] = fragment.sites ?? [];
      if (fragment.each === "loose") {
        if (sites.length !== 0)
          throw new Error("no site tells which loose solid it leaves with");
        for (const name of fragment.parts)
          for (const [n, part] of readLoose(context, name)) {
            const id: string = `${fragment.id}-${n}`;
            register(id);
            claim(owners, [part], id);
            fragments.push({ id, parts: [part] });
          }
        return;
      }
      register(fragment.id);
      const parts: string[] = fragment.parts.flatMap(
        (name: string): readonly string[] => readModelPart(context, name).ids,
      );
      claim(owners, parts, fragment.id);
      for (const site of sites) checkSite(context, site);
      claim(holders, sites, fragment.id);
      fragments.push({
        id: fragment.id,
        parts,
        ...(sites.length === 0 ? {} : { affordances: [...sites] }),
      });
    });
  return fragments;

  function register(id: string): void {
    if (ids.has(id)) throw new Error(`two fragments are named "${id}"`);
    ids.add(id);
  }
}

/** The loose solids of a part by their number, with their published ids. */
function readLoose(
  context: IModelContext,
  name: string,
): (readonly [number, string])[] {
  const { member, cell, inner } = findModelMember(context, name);
  const loose: readonly number[] =
    cell === null && inner === null ? (member.form!.loose ?? []) : [];
  if (loose.length === 0) throw new Error(`"${name}" has no loose solids`);
  const published: readonly string[] = readModelPart(context, name).ids;
  return loose.map((n: number) => [n, published[n]!] as const);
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
  let found: { kind: IAutoMovieAffordance["kind"] | "ball" } | undefined =
    context.contacts.get(site);
  if (found === undefined) {
    const { member, inner } = findModelMember(context, site);
    found = member.form!.nested?.model.affordances.find(
      ({ id }: IAutoMovieAffordance): boolean => id === inner,
    );
  }
  if (found === undefined) throw new Error(`no site is named "${site}"`);
  if (found.kind === "ball" || ARTICULATION_KINDS.includes(found.kind))
    throw new Error(`"${site}" is a joint, which leaves with its parts`);
}
