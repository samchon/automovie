import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import { holderLink } from "../frame-owners/holderLink";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { isOnLoose } from "../loose-running/isOnLoose";
import type { IRootSection } from "../root-carrying/IRootSection";
import type { IEdgeMover } from "./IEdgeMover";

/**
 * Find the frame of a relation that goes away from the other one, or answer `null` when neither may
 * move for it.
 *
 * It is the second one, and the first only where nothing moves that. A thing without a joint on the
 * way to its frame is not free while something else has its root just outside the contact. Then the
 * other frame goes, if it has a joint of its own, or if it is free itself and nothing that bears the
 * thing can move it. Where that finds no other one, the second frame stays and what has it is told.
 *
 * One on something loose is never led, because it moves by itself.
 *
 * @param props.edge Whether the contact begins or ends there. What holds a body before may be
 *   another one than what holds it behind.
 * @param props.contact The second of that edge.
 * @param props.sections What gives each root its place. It is asked for only where that decides.
 */
export function findEdgeMover(
  { staging, reads }: Pick<ITimed, "staging" | "reads">,
  relation: number,
  { edge, contact, sections }: {
    readonly edge: "begin" | "end";
    readonly contact: number;
    readonly sections: () => readonly IRootSection[];
  },
): IEdgeMover | null {
  const { frames } = staging.statements[relation]!;
  const may: readonly IAutoMovieResolvedPart.IUnknown[] = reads.statements[relation]!.may;
  const [first, other]: readonly IEdgeMover[] = ([1, 0] as const).flatMap((
    moving,
  ) => {
    const frame: IAutoMovieResolvedFrame = frames[moving]!;
    if (isOnLoose(frame)) return [];
    const owners: readonly number[] = ownersOfFrame(frame);
    const own: IAutoMovieResolvedPart.IUnknown | undefined = may.find(
      ({ body, root, coordinates }) => owners.includes(body) && (coordinates.length > 0 || (root && !staging.bodies[body]!.fixed)),
    );
    return own === undefined
      ? []
      : [{ moving, body: own.body, last: lastOf(staging.bodies[own.body]!.rig.links, frame, own), held: null }];
  });
  if (first === undefined) return null;
  const held: IRootSection | null = holdOn(first);
  if (held === null) return first;
  if (
    other !== undefined &&
    (other.last.coordinates.length > 0 ||
    (holdOn(other) === null &&
    !isBorneByJoint(held)))
  )
    return other;
  return { ...first, held };

  /** What has the root of a mover without a joint of its own, or `null` when nothing does. */
  function holdOn({ body, last }: IEdgeMover): IRootSection | null {
    if (last.coordinates.length > 0) return null;
    const section: IRootSection | undefined = sectionOf(body);
    return section === undefined || isFree(section) ? null : section;
  }

  function sectionOf(body: number): IRootSection | undefined {
    return sections().find(({ body: one, interval: { start, end } }) => one === body &&
      (edge === "begin" ? start < contact && contact <= end : start <= contact && contact < end));
  }

  /** Whether a joint or a free root below what has a body can move it along. */
  function isBorneByJoint(section: IRootSection): boolean {
    const seen: Set<number> = new Set();
    for (
      let at: IRootSection | undefined = section;
      at !== undefined && !seen.has(at.body);
    ) {
      seen.add(at.body);
      if (isFree(at)) return !staging.bodies[at.body]!.fixed;
      if (at.holder === -1) return false;
      const bearer: ReturnType<typeof holderLink> = holderLink(
        staging,
        at.body,
        at.holder,
      );
      if (bearer === null || bearer.body === -1) return false;
      const { links } = staging.bodies[bearer.body]!.rig;
      for (let link: number = bearer.link; link > 0; link = links[link]!.parent)
        if (links[link]!.count > 0) return true;
      at = sectionOf(bearer.body);
    }
    return false;
  }
}

/** Whether nothing gives a root its place, so that it stays where it was last in the world. */
function isFree({ by, holder }: IRootSection): boolean {
  return by === "rest" && holder === -1;
}

function lastOf(
  links: ITimed["staging"]["bodies"][number]["rig"]["links"],
  frame: IAutoMovieResolvedFrame,
  own: IAutoMovieResolvedPart.IUnknown,
): IAutoMovieResolvedPart.IUnknown {
  // A frame that is made of others has no chain of its own, so all that moves it counts.
  if (frame.type !== "fixed") return own;
  for (let link: number = frame.link; link > 0; link = links[link]!.parent) {
    const { first, count } = links[link]!;
    const coordinates: Int32Array = own.coordinates.filter(
      (one) => first <= one && one < first + count,
    );
    if (coordinates.length > 0)
      return { body: own.body, root: false, coordinates };
  }
  return { body: own.body, root: true, coordinates: new Int32Array(0) };
}
