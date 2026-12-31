import { AutoMovieGeometryDependency } from "@automovie/geometry";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { bodiesRead } from "../frame-owners/bodiesRead";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { bodiesOfRequest } from "../loose-running/bodiesOfRequest";
import { solidGroups } from "./solidGroups";
import { statementBodies } from "./statementBodies";

/**
 * Separate the checks of a staging before looking at any pose. The nodes after the bodies
 * stand for statements so even chains of named statements with no coordinates are followed.
 * A fixed beginning, a holder, a shared mass or a meeting is still a read. Without a bound
 * separating all reachable poses, a global clearance joins the solids and a loose run may
 * touch anything. A statement without bodies remains a check of the common clock.
 */
export function partStaging(
  { staging, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "reads">,
  runs?: readonly ILooseRequest[],
  seconds?: Float64Array,
): readonly partStaging.IPart[] {
  const { bodies, statements } = staging;
  const count = bodies.length;
  const edges: [number, number][] = [];
  const loose = runs === undefined &&
    bodies.some(({ rig }) => (rig.rig.loose?.length ?? 0) > 0);
  for (const [body, { start }] of bodies.entries()) {
    if (loose && body !== 0) edges.push([0, body]);
    if (start !== null)
      for (const other of bodiesRead(staging, start.in))
        edges.push([body, other]);
  }
  if (!loose)
    for (const group of solidGroups(staging, seconds))
      for (let i = 1; i < group.length; ++i) edges.push([group[0]!, group[i]!]);
  for (const [number, one] of statements.entries()) {
    const node = count + number;
    const read = reads.statements[number]!;
    for (const body of statementBodies(one, read))
      if (
      body >= 0 &&
      body < count
    )
      edges.push([node, body]);
    for (const frame of one.frames)
      for (const body of bodiesRead(staging, frame)) edges.push([node, body]);
    for (const other of read.statements)
      if (other >= 0) edges.push([node, count + other]);
  }
  // Once groupLoose has bounded the runs, it also tells which solids can meet them.
  for (const run of runs ?? []) {
    const own = bodiesOfRequest(run);
    if (own.length === 0) continue;
    for (const body of own)
      if (body !== own[0] && body < count) edges.push([own[0]!, body]);
    for (const reader of run.readers) edges.push([own[0]!, count + reader]);
    for (const { statement } of run.held ?? []) edges.push([own[0]!, count + statement]);
  }
  const groups = AutoMovieGeometryDependency.group(
    count + statements.length,
    edges,
  );
  const parts = new Map<number, { bodies: number[]; statements: number[] }>();
  for (const [node, group] of groups.entries()) {
    let part = parts.get(group);
    if (part === undefined)
      parts.set(group, part = { bodies: [], statements: [] });
    if (node < count) part.bodies.push(node);
    else part.statements.push(node - count);
  }
  return Array.from(parts.values(), (part) => ({
    bodies: Int32Array.from(part.bodies),
    statements: Int32Array.from(part.statements),
  }));
}

export namespace partStaging {
  /** One connected set, in declaration order. */
  export interface IPart {
    readonly bodies: Int32Array;
    readonly statements: Int32Array;
  }
}
