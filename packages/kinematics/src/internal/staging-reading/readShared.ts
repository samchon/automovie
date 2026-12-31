import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import type { PlainFrame } from "./PlainFrame";
import { addressKey } from "./addressKey";
import { canonicalValue } from "./canonicalValue";
import { memberDrawId } from "./memberDrawId";
import { memberScope } from "./memberScope";

/** Bind a name at its enclosing group or at one member of one cycle pass. */
export function readShared<Value extends number | PlainFrame>(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  kind: "number" | "frame",
  id: string,
  source: unknown,
  read: (owner: IReadingEntry) => Value | null,
  pass?: true,
): Value | null {
  const steps: string[] = id.split("/");
  const label: string | null = id.startsWith("@") ? steps.shift()!.slice(1) : null;
  const name: string = steps.pop() ?? "";
  const target: "cycle" | "group" = pass ? "cycle" : "group";
  let skip: number = steps.length;
  let child: IReadingEntry = entry;
  let scope: IReadingScope | null = entry.scope;
  while (scope?.holder) {
    if (scope.label === label && scope.holder.node.type === target) {
      if (skip === 0) break;
      --skip;
    }
    child = scope.holder;
    scope = scope.parent;
  }
  if (!scope?.holder || !name || name.startsWith("@") || label === "" ||
      (pass && label === null) || steps.some((step) => step !== "..")) {
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
      kind: "reference", segments, value: id,
      expected: `A name within an enclosing ${target}`,
      reason: `The shared ${kind} "${id}" has no matching ${target} in scope.`,
      fix: pass
        ? "Use @label/name within a member of a labelled cycle."
        : "Use a local name in an unlabelled group or @label/name in a labelled group.",
    });
    return null;
  }
  const owner: IReadingEntry = scope.holder;
  let statements: readonly IAutoMovieStagingStatement[] | undefined;
  let shared: string = `@${kind}/${name}`;
  if (owner.node.type === "cycle") {
    const index: number = child.segments[owner.segments.length + 1] as number;
    const member: IAutoMovieStagingCycle.IMember = owner.node.members[index]!;
    statements = member[scope.beside ?? "statements"];
    shared = `@${kind}/${memberDrawId(member)}/${name}`;
  }
  const address: IAutoMovieStagingAddress = {
    path: [...owner.address.path, shared],
    passes: pass ? child.address.passes : owner.address.passes,
  };
  const key: string = addressKey(address);
  reading.shared ??= new Map();
  const values: NonNullable<IReading["shared"]> = reading.shared;
  const known = values.get(key);
  if (known !== undefined) {
    if (Object.is(known.source, source) ||
        (typeof source === "object" && canonicalValue(reading, known.source) === canonicalValue(reading, source)))
      return known.value as Value;
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
      kind: "conflict", segments, value: id,
      expected: "One declaration per shared name",
      reason: `Another use of "${id}" in this ${pass ? "member's pass" : "group"} states a different ${kind}.`,
      fix: "Give independent inputs different names.",
    });
    return null;
  }
  const before: number = reading.report.errors.length;
  const value: Value | null = read({
    ...owner, address, shared, segments, scope,
    inside: statements ? [memberScope(scope, statements)] : owner.inside,
    phase: pass ? child.phase : owner.phase,
  });
  if (value !== null && reading.report.errors.length === before)
    values.set(key, { source, value });
  return value;
}
