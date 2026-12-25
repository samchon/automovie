import type { IAutoMovieRig } from "@automovie/interface";

import { AutoMovieGeometryDependency as Dependency } from "../../composition/AutoMovieGeometryDependency";
import { IDENTITY } from "./IDENTITY";
import type { IReadingReport } from "./IReadingReport";
import type { IRigNames } from "./IRigNames";
import { addFinding } from "./addFinding";
import { describeUnknown } from "./describeUnknown";
import { refuseName } from "./refuseName";

/**
 * Order the links of a rig depth first from its root, children in the order of their
 * joints. So a link and all that hangs on it follow each other without a gap.
 *
 * What makes no tree is read as one that keeps every link: a joint without a parent and one
 * that opens a ring begin at the root, and a link without a joint is fixed to it.
 *
 * @returns Numbers of the links in the declared rig, or `null` when the joints make no
 *   single tree. The faults are then in the report.
 * @reference Drake a09e1934 `multibody/topology/spanning_forest.cc` lines 240-267, `CreateDepthFirstReordering` (BSD-3-Clause), method.
 */
export function orderRigLinks(
  rig: IAutoMovieRig,
  names: IRigNames,
  report: IReadingReport,
): readonly number[] | null {
  const before: number = report.errors.length;
  const links: string[] = rig.links.map(({ id }): string => id);
  const leading: number[] = rig.links.map((): number => -1);
  const children: number[][] = rig.links.map((): number[] => []);
  if (links.length === 0) {
    addFinding(report, {
      kind: "missing",
      segments: ["links"],
      expected: "A link at least",
      reason: "The rig has no link, so nothing of it can be placed or drawn.",
      fix: "State the links of the body.",
    });
    return null;
  }
  const led: ReadonlySet<number | undefined> = new Set(
    (rig.joints ?? []).map(
      ({ child }): number | undefined => names.frames.get(child)?.index,
    ),
  );
  const rootOf: string | undefined = links.find(
    (id: string, link: number): boolean => names.frames.get(id)?.index === link && led.has(link) === false,
  );
  rig.joints?.forEach(({ id, parent, child }, index: number): void => {
    const [above, below] = (["parent", "child"] as const).map((
      side,
    ): number => {
      const name: string = side === "parent" ? parent : child;
      const found = names.frames.get(name);
      if (found?.kind === "link") return found.index;
      if (side === "child" || rootOf === undefined)
        refuseName(report, ["joints", index, side], name, "a link", links);
      else addFinding(report, { ...describeUnknown(["joints", index, side], name, "a link", links), remedy: { at: ["joints", index, side], to: rootOf } });
      return -1;
    });
    if (above! < 0 || below! < 0) return;
    if (leading[below!]! >= 0) {
      addFinding(report, {
        kind: "duplicate",
        segments: ["joints", index, "child"],
        value: child,
        expected: "One joint that leads to each link",
        reason: `The joint "${id}" leads to "${child}", and so does "${rig.joints![leading[below!]!]!.id}".`,
        fix: "Remove one of both, or close the loop by a coupling.",
      });
      return;
    }
    leading[below!] = index;
    children[above!]!.push(below!);
  });
  if (report.errors.length > before) return null;
  // A second link of one id is refused with its name, and no joint can mean it.
  const roots: number[] = leading.flatMap(
    (joint: number, link: number): readonly number[] =>
      joint < 0 && names.frames.get(links[link]!)?.index === link ? [link] : [],
  );
  roots.slice(1).forEach((root: number, extra: number): void => {
    const [id, first]: readonly string[] = [links[root]!, links[roots[0]!]!];
    addFinding(report, {
      kind: "reference",
      segments: ["links", root],
      value: id!,
      expected: "One link alone that is no joint's child",
      reason: `No joint leads to "${id!}", and "${first!}" is the root already.`,
      fix: "Add the joint that carries it, or make it a body of its own.",
      remedy: {
        at: ["joints", (rig.joints?.length ?? 0) + extra],
        to: {
          id: freeJoint(id!),
          parent: first!,
          child: id!,
          frame: IDENTITY,
          motion: { type: "axes", axes: [] },
        },
        note: `"${id!}" is read as fixed to "${first!}", at the place of its frame.`,
      },
    });
  });
  const parents: (readonly number[])[] = leading.map(
    (joint: number): readonly number[] =>
      joint < 0 ? [] : [names.frames.get(rig.joints![joint]!.parent)!.index],
  );
  const rings: readonly number[] = Dependency.couple(parents);
  const isRing = (link: number): boolean => rings[link] === link &&
    (parents[link]!.includes(link) ||
    rings.indexOf(link, link + 1) >= 0);
  for (const least of links.keys()) {
    if (isRing(least) === false) continue;
    const ring: number[] = [least];
    for (
      let next: number = parents[least]![0]!;
      next !== least;
      next = parents[next]![0]!
    )
      ring.push(next);
    const joints: string = ring.map((link: number): string => rig.joints![leading[link]!]!.id).join(
      ", ",
    );
    addFinding(report, {
      kind: "cycle",
      segments: ["joints", leading[least]!],
      value: links[least]!,
      expected: "A way from every link to the root",
      reason: `The joints ${joints} lead around in a ring.`,
      fix: "Open the ring at one joint and close it by a coupling of the type loop.",
      ...(rootOf === undefined ? {} : { remedy: { at: ["joints", leading[least]!, "parent"], to: rootOf } }),
    });
  }
  if (report.errors.length > before) return null;
  const order: number[] = [];
  const open: number[] = [roots[0]!];
  while (open.length > 0) {
    const link: number = open.pop()!;
    order.push(link);
    for (let index: number = children[link]!.length -
      1; index >= 0; --index)
      open.push(children[link]![index]!);
  }
  return order;

  /** An id that no coordinate has. */
  function freeJoint(link: string): string {
    let id: string = link;
    while (names.coordinates.has(id)) id = `${id}-fixed`;
    return id;
  }
}
