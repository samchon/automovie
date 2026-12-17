import type {
  IAutoMovieMotionProgram,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

import type { IMotionSourceScope } from "./IMotionSourceScope";
import { motionProgramError } from "./motionProgramError";

/**
 * Copy owned declaration data iteratively, preserving aliases and recursion.
 *
 * Keep the live environment outside the declaration. Inspect only ordinary
 * records and arrays. An accessor is an invalid data declaration and is
 * never called. An array gap reports the entire missing run in one finding.
 */
export function snapshotMotionProgram(
  input: IAutoMovieMotionProgram,
  errors: IAutoMovieMotionProgramError[],
  incomplete: Set<object>,
  scope?: IMotionSourceScope,
): IAutoMovieMotionProgram {
  interface IEntry {
    readonly target: object;
    readonly path: string;
  }
  const copies: Map<object, IEntry> = new Map();
  const result: IAutoMovieMotionProgram = { roots: [] };
  copies.set(input, { target: result, path: "" });
  for (const [source, { target, path }] of copies) {
    const array: boolean = Array.isArray(source);
    let next: number = 0;
    function gap(last: number): void {
      if (last >= next) {
        incomplete.add(target);
        errors.push(
          motionProgramError(
            `${path}[${next}]`,
            "",
            last,
            `Missing declaration entries ${next} through ${last}.`,
            "Supply a dense list of declarations.",
          ),
        );
      }
    }
    for (const key of Object.keys(source)) {
      if (array) {
        const index: number = Number(key);
        if (
          !Number.isInteger(index) ||
          index < 0 ||
          index >= 0xffffffff ||
          String(index) !== key
        )
          continue;
        gap(index - 1);
        next = index + 1;
      }
      const field: string = array
        ? `${path}[${key}]`
        : path.length === 0
          ? key
          : `${path}.${key}`;
      const entry: PropertyDescriptor = Object.getOwnPropertyDescriptor(
        source,
        key,
      )!;
      if (!("value" in entry) || typeof entry.value === "function") {
        incomplete.add(target);
        errors.push(
          motionProgramError(
            field,
            "",
            key,
            "This member is a live observation.",
            "Supply plain data here and bind live inputs separately.",
          ),
        );
        continue;
      }
      const value: unknown = entry.value;
      let owned: unknown = value;
      if (value !== null && typeof value === "object") {
        let nested: IEntry | undefined = copies.get(value);
        if (nested === undefined) {
          const target: object = Array.isArray(value)
            ? []
            : Object.getPrototypeOf(value) === null
              ? Object.create(null)
              : {};
          if (scope !== undefined && value === scope.source)
            scope.owned = target;
          nested = { target, path: target === scope?.owned ? "" : field };
          copies.set(value, nested);
        }
        owned = nested.target;
      }
      Object.defineProperty(target, key, {
        value: owned,
        configurable: true,
        enumerable: true,
        writable: true,
      });
    }
    if (Array.isArray(source)) gap(source.length - 1);
  }
  if (incomplete.size !== 0) {
    // Build reverse ownership only on malformed input. A distinct root
    // can still report an independent invalid reference or call cycle.
    const owners: Map<object, object[]> = new Map();
    for (const { target } of copies.values()) {
      const children: readonly unknown[] = Object.values(target);
      for (const child of children) {
        if (child === null || typeof child !== "object") continue;
        const parents: object[] | undefined = owners.get(child);
        if (parents === undefined) owners.set(child, [target]);
        else parents.push(target);
      }
    }
    for (const child of incomplete)
      for (const parent of owners.get(child) ?? []) incomplete.add(parent);
  }
  return result;
}
