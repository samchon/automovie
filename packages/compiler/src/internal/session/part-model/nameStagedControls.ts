import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";

/**
 * Give each public control that a staging names the coordinate that it has in the rig of its body.
 *
 * Every reference to a coordinate has the text `of` and, unless a record around it names the body,
 * the text `body`. No other record of a staging has the text `of`, so the walk needs no list of
 * statements, measures or numbers. A list `joints`, as of a release, names controls too. A body
 * without a part model keeps its names.
 *
 * A name that the body does not have, and a command to a control that follows another one, are told.
 * What holds no such name comes back as the same object.
 *
 * @param body The body that owns `value`, where no record around a reference names one.
 */
export function nameStagedControls<Value>(
  value: Value,
  compiledByBody: Pick<ReadonlyMap<string, IAutoMovieGeometryPartCompiled>, "get">,
  errors: Pick<IAutoMovieCompilerFinding<"unsupported" | "reference">[], "push">,
  segments: readonly (string | number)[],
  body?: string,
): Value {
  /** The way from the value to where the walk is. Only a finding copies it. */
  const path: (string | number)[] = [];
  return walk(value, { body, sources: [] }) as Value;

  function walk(item: unknown, around: IAround): unknown {
    if (item === null || typeof item !== "object") return item;
    if (Array.isArray(item)) return walkList(item, (one) => walk(one, around));
    const record = item as Fields;
    const inside: IAround = typeof record.body !== "string" && record.location === undefined
      ? around
      : {
          body: typeof record.body === "string" ? record.body : around.body,
          sources: record.location === undefined
            ? around.sources
            : [record.location as IAutoMovieCompilerLocation],
        };
    let changed: Record<string, unknown> | undefined;
    const compiled = inside.body === undefined ||
      (typeof record.of !== "string" && !(Array.isArray(record.joints) && record.joints.length))
      ? undefined
      : compiledByBody.get(inside.body);
    for (const name of Object.keys(record)) {
      const part: unknown = record[name];
      if (name === "location" || part === null || typeof part !== "object") continue;
      path.push(name);
      const own: unknown = name === "joints" && compiled !== undefined && Array.isArray(part)
        ? walkList(part, (joint) =>
            typeof joint === "string"
              ? (controlOf(compiled, joint, inside)?.target ?? joint)
              : walk(joint, inside),
          )
        : walk(part, inside);
      path.pop();
      if (own !== part) (changed ??= { ...record })[name] = own;
    }
    if (compiled === undefined || typeof record.of !== "string") return changed ?? item;
    path.push("of");
    const control = controlOf(compiled, record.of, inside);
    if (control !== undefined && "value" in record && !control.writable)
      errors.push(
        finding(
          "unsupported",
          [...segments, ...path],
          inside.sources,
          record.of,
          "A control that its body can be told",
          `The control "${record.of}" of "${inside.body}" is ${control.drive} and takes no value of its own.`,
          "Give the value to the control that it follows.",
        ),
      );
    path.pop();
    return control === undefined
      ? (changed ?? item)
      : {
          ...(changed ?? record),
          of: control.target,
          ...(record.axis === undefined && control.axisId !== undefined
            ? { axis: control.axisId }
            : {}),
        };
  }

  /** Read every item at its place. A list in which none changes stays the same object. */
  function walkList(list: readonly unknown[], read: (item: unknown) => unknown): readonly unknown[] {
    let changed: unknown[] | undefined;
    for (const [i, item] of list.entries()) {
      // A list of numbers, such as the points of a path, names nothing.
      if (item === null || typeof item === "number") continue;
      path.push(i);
      const own: unknown = read(item);
      path.pop();
      if (own !== item) (changed ??= [...list])[i] = own;
    }
    return changed ?? list;
  }

  function controlOf(
    compiled: IAutoMovieGeometryPartCompiled,
    name: string,
    { body: owner, sources }: IAround,
  ): IAutoMovieGeometryPartCompiled.IControl | undefined {
    if (Object.hasOwn(compiled.controls, name)) return compiled.controls[name]!;
    errors.push(
      finding(
        "reference",
        [...segments, ...path],
        sources,
        name,
        "A public control of the body",
        `The body "${owner}" has no public control "${name}".`,
        "Name a control that its part model exports.",
      ),
    );
    return undefined;
  }
}

/** A record whose fields are only known by name. */
type Fields = Readonly<Record<string, unknown>>;

/** What the records around a value say about it. */
interface IAround {
  readonly body: string | undefined;
  readonly sources: readonly IAutoMovieCompilerLocation[];
}
