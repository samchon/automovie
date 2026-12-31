import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartCoat,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IPartLookEntry } from "./IPartLookEntry";
import { canProjectLook } from "./canProjectLook";
import { indexPartCourses } from "./indexPartCourses";
import type { partCourseSegment } from "./partCourseSegment";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Segment = string | ReturnType<typeof partCourseSegment>;

interface ITarget {
  readonly key: string;
  readonly segments: readonly string[];
  readonly coat: IAutoMoviePartCoat;
  readonly valid: boolean;
  matched: boolean;
}

interface IBranch {
  readonly children: Map<string, IBranch>;
  target?: ITarget;
}

/** Resolve only stated coats against emitted paths, including inserted references. */
export function collectPartCoats() {
  const scopes = new Map<string, IBranch>();
  const targets: ITarget[] = [];
  function visit(
    coats: NonNullable<IAutoMoviePartUse["coats"]>,
    path: readonly Segment[],
    at: readonly string[],
  ): void {
    const root: IBranch = { children: new Map() };
    for (const [key, value] of Object.entries(coats)) {
      let branch = root;
      for (const name of key === "." ? [] : splitTarget(key)) {
        let child = branch.children.get(name);
        if (!child) branch.children.set(name, child = { children: new Map() });
        branch = child;
      }
      const coat = typeof value === "string" ? { color: value } : value;
      const target: ITarget = {
        key, segments: [...at, "coats", key], coat, valid: canProjectLook(coat), matched: false,
      };
      branch.target = target;
      targets.push(target);
    }
    scopes.set(JSON.stringify(path), root);
  }

  function apply(
    looks: Map<string, IPartLookEntry>,
    read: () => IAutoMovieGeometryPartCompiled | null,
    errors: Finding[],
  ): void {
    if (!targets.length) return;
    const compiled = read();
    if (!compiled) return;
    const scopeAt = indexPartCourses(scopes.keys(), "look");
    const lookAt = indexPartCourses(looks.keys(), "look");
    for (const { path, partIds, sourcePath } of compiled.occurrences) {
      if (!partIds.length) continue;
      const original = lookAt(looks, path);
      const repeated = new Map<number, string>();
      let depth = 0;
      for (let i = 0; i < sourcePath.length; ++i) {
        if (sourcePath[i] !== "uses") continue;
        const name = sourcePath[++i];
        const kind = sourcePath[i + 1];
        ++depth;
        if (typeof name === "string" && (kind === "copies" || kind === "course") &&
            path[depth]?.startsWith(name) && path[depth] !== name)
          repeated.set(depth, name);
      }
      let coat = original?.coat;
      // An enclosing use wins per field. Within one use visit the shared
      // copy branch before the branch for the exact occurrence.
      for (let i = path.length; i > 0; --i) {
        const scope = scopeAt(scopes, path.slice(0, i));
        if (scope) match(scope, i);
      }
      if (coat !== original?.coat)
        looks.set(JSON.stringify(path), { ...original, coat });

      function match(branch: IBranch, index: number): void {
        if (index === path.length) {
          const entry = branch.target;
          if (!entry) return;
          entry.matched = true;
          if (entry.valid) coat = { ...coat, ...entry.coat };
          return;
        }
        const label = path[index]!;
        const bracket = label.endsWith("]") ? label.lastIndexOf("[") : -1;
        const group = repeated.get(index) ?? (bracket > 0 ? label.slice(0, bracket) : undefined);
        if (group !== undefined) {
          const shared = branch.children.get(group);
          if (shared) match(shared, index + 1);
        }
        const exact = branch.children.get(label);
        if (exact) match(exact, index + 1);
      }
    }
    for (const { key, segments, matched, valid } of targets) {
      if (matched && valid) continue;
      errors.push({
        domain: "compiler", producer: "partModel.look", severity: "error",
        kind: matched ? "range" : "reference",
        path: "", segments, sources: [], iterations: [], value: key,
        expected: matched ? "A valid swatch and finish factors in [0, 1]" : "An active leaf path",
        reason: matched ? "Invalid occurrence finish." : "No active leaf matches this coat.",
        fix: matched ? "Correct the colour or finish factors." : "Name an active leaf relative to this use.",
      });
    }
  }
  return { visit, apply };
}

/** A copy key can itself contain slashes. Only a slash between uses separates names. */
function splitTarget(key: string): readonly string[] {
  const names: string[] = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < key.length; ++i) {
    if (key[i] === "[") ++depth;
    else if (key[i] === "]" && depth) --depth;
    else if (key[i] === "/" && !depth) {
      names.push(key.slice(start, i));
      start = i + 1;
    }
  }
  names.push(key.slice(start));
  return names;
}
