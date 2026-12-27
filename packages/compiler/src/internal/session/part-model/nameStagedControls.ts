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
 * statements, measures or numbers. A body without a part model keeps its names.
 *
 * A name that the body does not have, and a command to a control that follows another one, are told.
 * What holds no such name comes back as the same object.
 *
 * @param body The body that owns `value`, where no record around a reference names one.
 */
export function nameStagedControls<Value>(
  value: Value,
  compiledByBody: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>,
  errors: IAutoMovieCompilerFinding[],
  segments: readonly (string | number)[],
  body?: string,
): Value {
  return walk(value, segments, { body, sources: [] }) as Value;

  function walk(
    item: unknown,
    path: readonly (string | number)[],
    around: IAround,
  ): unknown {
    if (item === null || typeof item !== "object") return item;
    if (Array.isArray(item)) {
      const own: readonly unknown[] = item.map((one: unknown, i: number) =>
        walk(one, [...path, i], around),
      );
      return own.some((one, i) => one !== item[i]) ? own : item;
    }
    const record = item as Fields;
    const inside: IAround = {
      body: typeof record.body === "string" ? record.body : around.body,
      sources: record.location === undefined
        ? around.sources
        : [record.location as IAutoMovieCompilerLocation],
    };
    let changed: Record<string, unknown> | undefined;
    for (const [name, part] of Object.entries(record)) {
      if (name === "location") continue;
      const own: unknown = walk(part, [...path, name], inside);
      if (own !== part) (changed ??= { ...record })[name] = own;
    }
    const compiled = typeof record.of === "string" && inside.body !== undefined
      ? compiledByBody.get(inside.body)
      : undefined;
    if (compiled === undefined) return changed ?? item;
    const control = controlOf(compiled, record, path, inside);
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

  function controlOf(
    compiled: IAutoMovieGeometryPartCompiled,
    record: Fields,
    path: readonly (string | number)[],
    { body: owner, sources }: IAround,
  ): IAutoMovieGeometryPartCompiled.IControl | undefined {
    const name = record.of as string;
    if (!Object.hasOwn(compiled.controls, name)) {
      errors.push(
        finding(
          "reference",
          [...path, "of"],
          sources,
          name,
          "A public control of the body",
          `The body "${owner}" has no public control "${name}".`,
          "Name a control that its part model exports.",
        ),
      );
      return undefined;
    }
    const control = compiled.controls[name]!;
    if ("value" in record && !control.writable)
      errors.push(
        finding(
          "unsupported",
          [...path, "of"],
          sources,
          name,
          "A control that its body can be told",
          `The control "${name}" of "${owner}" is ${control.drive} and takes no value of its own.`,
          "Give the value to the control that it follows.",
        ),
      );
    return control;
  }
}

/** A record whose fields are only known by name. */
type Fields = Readonly<Record<string, unknown>>;

/** What the records around a value say about it. */
interface IAround {
  readonly body: string | undefined;
  readonly sources: readonly IAutoMovieCompilerLocation[];
}
