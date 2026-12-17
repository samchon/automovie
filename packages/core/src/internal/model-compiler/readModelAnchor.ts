import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import { findModelMember } from "./findModelMember";

/**
 * Collect the parts an anchor reads, before any is placed.
 *
 * @param reads Receives the ids of the parts and lines of this model.
 * @param trail The joints and sites the anchor is reached through.
 * @throws {Error} If a name is unknown, two starting points stand together or
 *   joints and sites stand on one another in a circle.
 */
export function readModelAnchor(
  context: IModelContext,
  anchor: IAutoMovieModelAnchor,
  reads: Set<string>,
  trail: readonly string[] = [],
): void {
  const starts: string[] = (["align", "station", "contact"] as const).filter(
    (name): boolean => anchor[name] !== undefined,
  );
  if (starts.length > 1)
    throw new Error(`an anchor takes one of ${starts.join(" and ")}`);
  if (anchor.turn !== undefined && anchor.facing !== undefined)
    throw new Error("an anchor takes one of turn and facing");
  if (anchor.part !== null)
    reads.add(findModelMember(context, anchor.part).member.id);
  else if (starts[0] === "align" || starts[0] === "station")
    throw new Error(`the model's own frame has no ${starts[0]}`);
  if (anchor.contact === undefined) return;
  const own: IAutoMovieModelJoint | IAutoMovieModelSite | undefined =
    context.contacts.get(anchor.contact);
  if (own === undefined) {
    // A joint or site inside an assembly has its name under the assembly's.
    const slash: number = anchor.contact.indexOf("/");
    if (slash <= 0)
      throw new Error(
        `no joint or site is named "${anchor.contact}"; they are ${[...context.contacts.keys()].join(", ")}`,
      );
    reads.add(findModelMember(context, anchor.contact).member.id);
    return;
  }
  if (trail.includes(anchor.contact))
    throw new Error(
      `these joints and sites stand on one another: ${[...trail, anchor.contact].join(", ")}`,
    );
  readModelAnchor(context, own.at, reads, [...trail, anchor.contact]);
}
