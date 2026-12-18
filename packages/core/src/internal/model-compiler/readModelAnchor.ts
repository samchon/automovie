import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import { MODEL_ANCHOR_STARTS } from "./MODEL_ANCHOR_STARTS";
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
  if (anchor.copy !== undefined)
    throw new Error(
      `"${anchor.part}" has no ${anchor.copy} copy here: only a repeated part has a first and a last, and a next for what is repeated with it`,
    );
  const starts: string[] = MODEL_ANCHOR_STARTS.filter(
    (name): boolean => anchor[name] !== undefined,
  );
  if (starts.length > 1)
    throw new Error(`an anchor takes one of ${starts.join(" and ")}`);
  const turns: string[] = (["turn", "facing", "until"] as const).filter(
    (name): boolean => anchor[name] !== undefined,
  );
  if (turns.length > 1)
    throw new Error(`an anchor takes one of ${turns.join(" and ")}`);
  if (anchor.part !== null) {
    reads.add(findModelMember(context, anchor.part).member.id);
    if (anchor.stands !== undefined)
      throw new Error("only the model's own frame rises for what stands on it");
  } else if (
    ["station", "limb", "touch", "nearest", "farthest"].includes(
      starts[0] ?? "",
    )
  )
    throw new Error(`the model's own frame has no ${starts[0]}`);
  else if (anchor.align !== undefined)
    for (const id of context.members.keys()) reads.add(id);
  // It hangs from this anchor, so it is no part the anchor waits for.
  if (anchor.stands !== undefined) findModelMember(context, anchor.stands.part);
  const { touch, cast, nearest, facing, spread } = anchor;
  const along: IAutoMovieModelAnchor.IFacing["along"] = facing?.along;
  const stop: IAutoMovieModelAnchor.ICast["stop"] = cast?.stop;
  for (const other of [
    touch?.about,
    nearest,
    spread !== undefined && "to" in spread ? spread.to : undefined,
    typeof along === "object" && "to" in along ? along.to : undefined,
    anchor.until?.plane,
    cast?.from,
    cast?.toward !== undefined && "to" in cast.toward
      ? cast.toward.to
      : undefined,
    ...(typeof stop === "object" ? [stop].flat() : []).map((one) =>
      "plane" in one ? one.plane : one.from,
    ),
  ])
    if (other !== undefined) readModelAnchor(context, other, reads, trail);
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
  const through: readonly string[] = [...trail, anchor.contact];
  readModelAnchor(context, own.at, reads, through);
  if ("to" in own && own.to !== undefined)
    readModelAnchor(context, own.to, reads, through);
}
