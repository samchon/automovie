import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { carrierOf } from "./carrierOf";

/**
 * List the parts that ride each link of a model.
 *
 * A line between two points is no matter of a link and is left out. A part of a link that
 * a supplied rig holds fixed rides the link before it that moves.
 */
export function linkParts(
  source: Pick<IModelSource, "entity" | "fixedParts" | "joints" | "lines" | "restLinks">,
  tree: IModelTree,
): ReadonlyMap<string, readonly string[]> {
  const lines: ReadonlySet<string> = new Set(
    source.lines.map((line) => line.id),
  );
  const parts: Map<string, Set<string>> = new Map([
    [tree.root, new Set(source.fixedParts)],
  ]);
  for (const joint of source.joints) parts.set(joint.id, new Set(joint.parts));
  for (const body of source.entity?.bodies ?? [])
    for (const part of body.parts)
      parts.get(carrierOf(source, tree, body.link).link)?.add(part);
  return new Map(
    [...parts].map(([link, own]): [string, readonly string[]] => [
      link,
      [...own].filter((part) => !lines.has(part)),
    ]),
  );
}
