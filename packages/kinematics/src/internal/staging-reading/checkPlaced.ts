import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import { frameBodyIds } from "./frameBodyIds";
import { isLaterPass } from "./isLaterPass";
import { listNodes } from "./listNodes";

/**
 * Refuse each body that nothing places: no start, no relation, no way, no base with a root
 * and no change. What a group of a choice states counts, because it can be taken.
 *
 * A base whose root names no frame counts from a way of the body or from its begin, so
 * without either it is refused as well.
 *
 * @param goesOn Ids of the bodies that begin where an earlier motion left them.
 */
export function checkPlaced(
  { staging, report, entries }: IReading,
  goesOn: readonly string[],
): void {
  const nodes: readonly IAutoMovieStagingStatement[] = listNodes(
    staging.statements,
  );
  const known: ReadonlySet<string> = new Set([
    ...goesOn,
    ...staging.bodies.flatMap(({ id, start }): readonly string[] => (start === undefined ? [] : [id])),
    ...nodes.flatMap((node): readonly string[] => {
      if (node.type === "path" && node.course.type !== "rate")
        return frameBodyIds(node.course.frame);
      return node.type === "replace" ? node.begins.map(({ body }): string => body) : [];
    }),
  ]);
  for (const { node, segments, address } of entries)
    if (
      node.type === "base" &&
      node.root !== undefined &&
      node.root.in === undefined &&
      known.has(node.body) === false &&
      address.passes.some(isLaterPass) === false
    )
      Reading.addFinding(report, {
        kind: "missing", segments: [...segments, "root", "in"], expected: "The frame in which the places are stated",
        reason: `"${node.body}" has neither a way nor a start from which the places could count.`, fix: "Name the frame, or state where the body begins.",
        remedy: { at: [...segments, "root", "in"], to: { type: "world" } },
      });
  const placed: ReadonlySet<string> = new Set([...known, ...nodes.flatMap((
    node,
  ): readonly string[] => {
    if (node.type === "relation")
      return [...frameBodyIds(node.a), ...frameBodyIds(node.b)];
    return node.type === "base" && node.root !== undefined ? [node.body] : [];
  })]);
  staging.bodies.forEach(({ id, start }, index: number): void => {
    if (start === undefined && placed.has(id) === false)
      Reading.addFinding(report, {
        kind: "missing", segments: ["bodies", index, "start"], value: id, expected: "A start, a relation, a way or a base with a root",
        reason: `Nothing places "${id}".`, fix: "State where it begins, or what bears it.",
      });
  });
}
