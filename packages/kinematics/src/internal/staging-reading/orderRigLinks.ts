import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type { IAutoMovieRig } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigNames } from "./IRigNames";
import { addFinding } from "./addFinding";
import { refuseName } from "./refuseName";

/**
 * Order the links of a rig depth first from its root, children in the order of their
 * joints. So a link and all that hangs on it follow each other without a gap.
 *
 * @returns Numbers of the links in the declared rig, or `null` when the joints make no
 *   single tree. The faults are then in the report.
 * @reference Drake a09e1934 `multibody/topology/spanning_forest.cc` lines 240-267, `CreateDepthFirstReordering` (BSD-3-Clause), method.
 */
export function orderRigLinks(rig: IAutoMovieRig, names: IRigNames, report: IReadingReport): readonly number[] | null {
  const before: number = report.errors.length;
  const links: string[] = rig.links.map(({ id }): string => id);
  const leading: number[] = rig.links.map((): number => -1);
  const children: number[][] = rig.links.map((): number[] => []);
  rig.joints?.forEach(({ id, parent, child }, index: number): void => {
    const [above, below] = (["parent", "child"] as const).map((side): number => {
      const name: string = side === "parent" ? parent : child;
      const found = names.frames.get(name);
      if (found?.kind === "link") return found.index;
      refuseName(report, ["joints", index, side], name, "a link", links);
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
  const roots: number[] = leading.flatMap((joint: number, link: number): readonly number[] =>
    joint < 0 && names.frames.get(links[link]!)?.index === link ? [link] : []);
  for (const root of roots.slice(1))
    addFinding(report, {
      kind: "reference",
      segments: ["links", root],
      value: links[root]!,
      expected: "One link alone that is no joint's child",
      reason: `No joint leads to "${links[root]!}", and "${links[roots[0]!]!}" is the root already.`,
      fix: "Add the joint that carries it, or make it a body of its own.",
    });
  const parents: (readonly number[])[] = leading.map((joint: number): readonly number[] =>
    joint < 0 ? [] : [names.frames.get(rig.joints![joint]!.parent)!.index]);
  const rings: readonly number[] = Dependency.couple(parents);
  const isRing = (link: number): boolean => rings[link] === link && (parents[link]!.includes(link) || rings.indexOf(link, link + 1) >= 0);
  for (const least of links.keys()) {
    if (isRing(least) === false) continue;
    const ring: number[] = [least];
    for (let next: number = parents[least]![0]!; next !== least; next = parents[next]![0]!) ring.push(next);
    const joints: string = ring.map((link: number): string => rig.joints![leading[link]!]!.id).join(", ");
    addFinding(report, {
      kind: "cycle",
      segments: ["joints", leading[least]!],
      value: links[least]!,
      expected: "A way from every link to the root",
      reason: `The joints ${joints} lead around in a ring.`,
      fix: "Open the ring at one joint and close it by a coupling of the type loop.",
    });
  }
  if (report.errors.length > before) return null;
  const order: number[] = [];
  const open: number[] = [roots[0]!];
  while (open.length > 0) {
    const link: number = open.pop()!;
    order.push(link);
    for (let index: number = children[link]!.length - 1; index >= 0; --index) open.push(children[link]![index]!);
  }
  return order;
}
