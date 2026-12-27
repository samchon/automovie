import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";
import { modelPartName } from "./modelPartName";

/**
 * Place the carrier before any member, even if a hanging part was declared first. A
 * group that cannot move as one is told and stays where its connections put it.
 */
export function movingParts(
  elements: ReadonlyMap<string, IAutoMovieModelElement>, links: ReadonlyMap<string, IAutoMovieModelConnection>,
  issues: ModelIssues, path: (id: string) => readonly (string | number)[],
  linkPath: (link: object) => readonly (string | number)[],
): { owner: Map<string, string>; groups: Map<string, string[]> } {
  const owner = new Map<string, string>();
  const groups = new Map<string, string[]>();
  for (const [root, { shape }] of elements) {
    const link = links.get(root);
    const clear = shape.type === "strut" ? shape.clear : link?.clear;
    if (!clear) continue;
    const at = link
      ? [...linkPath(link), "clear"]
      : [...path(root), "shape", "clear"];
    const members = issues.attempt("model.assembly", at, () =>
      gather(root, clear),
    );
    if (!members) continue;
    for (const id of members) owner.set(id, root);
    groups.set(root, [...members].slice(1));
  }
  return { owner, groups };

  function gather(
    root: string,
    clear: IAutoMovieModelConnection.IClear,
  ): Set<string> {
    const members = new Set([root]);
    for (const id of clear.with ?? []) {
      if (!elements.has(id) || members.has(id))
        throw new RangeError(`Missing or repeated moving member ${id}`);
      members.add(id);
    }
    for (const id of members) {
      if (owner.has(id))
        throw new RangeError(`Overlapping moving groups on ${id}`);
      if (id === root) continue;
      const child = elements.get(id)!.shape;
      const connection = links.get(id);
      if (connection) {
        attached(connection.parent);
        attached(connection.child);
      } else if (
        child.type === "strut" ||
        child.type === "oval" ||
        child.type === "plate"
      ) {
        attached(child.from);
        attached(child.to);
      } else throw new RangeError(`No rigid connection from ${root} to ${id}`);
    }
    return members;

    function attached(at: IAutoMovieModelAnchor): void {
      const name = modelPartName(at.part);
      if (!name || !members.has(name) || at.contact || at.touch || at.cast || at.nearest || at.until ||
        (at.spread && "to" in at.spread) ||
        (at.facing?.along &&
          typeof at.facing.along === "object" &&
          "to" in at.facing.along))
        throw new RangeError(`A companion of ${root} must translate with it`);
    }
  }
}
