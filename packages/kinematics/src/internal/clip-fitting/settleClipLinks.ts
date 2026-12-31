import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { ClipFindingReport } from "./ClipFindingReport";
import { settleClipTurn } from "./settleClipTurn";

type ILink = AutoMovieKinematicsClipFitting.ILink;

/** A recording without a link shows a body that stands in its compared pose. */
const NOTHING: ILink = {
  id: "",
  parent: null,
  rest: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  },
};

/**
 * Bring the links of a recording into trees, each parent before its children.
 *
 * A second link of one name is left out. A link that names no link of the recording stands
 * in its world, as every other root does, and keeps its recorded way. A ring is opened
 * at its last link. A negative scale mirrors a link. One of 0 leaves nothing of the links behind
 * it, so it is read as 1.
 */
export function settleClipLinks(
  links: readonly ILink[],
  tell: ClipFindingReport,
): readonly ILink[] {
  if (links.length === 0) {
    tell({
      kind: "missing",
      segments: ["links"],
      value: 0,
      expected: "The links of the recorded body",
      reason: "The recording has no link, so the body stands in its compared pose.",
      fix: "State its links, a parent before its children.",
    });
    return [NOTHING];
  }
  const numbers: Map<string, number> = new Map();
  links.forEach(({ id }, index) => {
    if (!numbers.has(id)) numbers.set(id, index);
    else tell({
      kind: "duplicate", segments: ["links", index, "id"], value: id, expected: "A name of its own",
      reason: `Two links are named ${id}. The first one counts.`, fix: "Rename one of them.",
    });
  });
  const parents: number[] = links.map(({ id, parent }, index) => {
    const at: number | undefined = parent === null ? -1 : numbers.get(parent);
    if (at !== undefined) return at;
    tell({
      kind: "reference",
      segments: ["links", index, "parent"],
      value: parent,
      expected: "The id of a link",
      reason: `${id} is carried by ${parent}, which is no link of the recording. It stands in the world.`,
      fix: "Name the link that carries it.",
    });
    return -1;
  });
  const visited = new Uint8Array(links.length);
  for (const start of numbers.values()) {
    if (visited[start]) continue;
    const way: number[] = [];
    let at: number = start;
    for (; at >= 0 && !visited[at]; at = parents[at]!) {
      visited[at] = 1;
      way.push(at);
    }
    const ring = at >= 0 && visited[at] === 1;
    for (const link of way) visited[link] = 2;
    if (!ring) continue;
    let last = at;
    for (let next = parents[at]!; next !== at; next = parents[next]!)
      last = Math.max(last, next);
    tell({
      kind: "cycle",
      segments: ["links", last, "parent"],
      value: links[last]!.parent,
      expected: "A link that it does not carry itself",
      reason: `${links[last]!.id} is carried by a link that it carries. The ring is opened there, and it stands in the world.`,
      fix: "Name the link that carries the ring.",
    });
    parents[last] = -1;
  }

  const order: number[] = [];
  visited.fill(0);
  const enter = (link: number): void => {
    const way: number[] = [];
    for (
      let at: number = link;
      at >= 0 && !visited[at];
      at = parents[at]!
    ) {
      visited[at] = 1;
      way.push(at);
    }
    for (let i = way.length - 1; i >= 0; --i) order.push(way[i]!);
  };
  for (const link of numbers.values()) {
    if (parents[link]! > link)
      tell({
        kind: "range", segments: ["links", link, "parent"], value: links[link]!.parent, expected: "A parent that stands before its child",
        reason: `${links[link]!.parent} stands behind ${links[link]!.id}. The links are put in order.`, fix: "List every link behind the one that carries it.",
      }, "warning");
    enter(link);
  }
  return order.map((index) => {
    const { id, rest, compare } = links[index]!;
    const size = (axis: "x" | "y" | "z"): number => {
      if (rest.scale[axis] !== 0) return rest.scale[axis];
      tell({
        kind: "range",
        segments: ["links", index, "rest", "scale", axis],
        value: rest.scale[axis],
        expected: "A scale other than 0",
        reason: `The size of ${id} is ${rest.scale[axis]}. It is taken as 1.`,
        fix: "State the size of the link, below 0 for a mirrored one.",
      });
      return 1;
    };
    return {
      id,
      parent: parents[index]! < 0 ? null : links[parents[index]!]!.id,
      rest: {
        ...rest,
        rotation: settleClipTurn(
          rest.rotation,
          ["links", index, "rest", "rotation"],
          tell,
        ),
        scale: { x: size("x"), y: size("y"), z: size("z") },
      },
      ...(compare && { compare: settleClipTurn(compare, ["links", index, "compare"], tell) }),
    };
  });
}
