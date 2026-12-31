import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";

/** Sentinel marking an invalid control assignment or affected statement to be omitted while keeping valid neighbors. */
const OMIT: unique symbol = Symbol("omitInvalidControl");

/**
 * Translate every public control and public frame name on a part-model body in a staging into its
 * rig identifier at one place.
 *
 * - Every reference to a coordinate has `of` (and `body`, or inherits `body` from around it); a
 *   list `joints` on a release names controls too.
 * - Every reference to a body frame has `type: "body"`, `body` and `frame`. On a body made of
 *   parts, only what the outermost part publishes (its public sites, its root link and the links
 *   of its own joints) is reachable here. Nested internal paths and names held only by a control
 *   are refused with the body's published sites and links.
 * - A body without a part model (such as a hand-written rig) keeps all of its names unchanged.
 *
 * Invalid references are told and omitted (or fall back to the body's root frame inside `start`)
 * so valid neighboring controls, frames and bodies still compile without exposing private joints.
 * What holds no changed name comes back as the same object.
 *
 * @param body The body that owns `value`, where no record around a reference names one.
 */
export function nameStagedControls<Value>(
  value: Value,
  compiledByBody: Pick<ReadonlyMap<string, IAutoMovieGeometryPartCompiled>, "get">,
  errors: Pick<IAutoMovieCompilerFinding<"unsupported" | "reference" | "conflict">[], "push">,
  segments: readonly (string | number)[],
  body?: string,
  omitInvalid: boolean = false,
): Value {
  /** The way from the value to where the walk is. Only a finding copies it. */
  const path: (string | number)[] = [];
  const inBodyStart: boolean = segments[0] === "bodies" && segments[2] === "start";
  const resolved: unknown = walk(value, { body, sources: [] });
  return (resolved === OMIT ? value : resolved) as Value;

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
    const isBodyFrame: boolean =
      record.type === "body" && typeof record.body === "string" && typeof record.frame === "string";
    const needsCompiled: boolean =
      typeof record.of === "string" ||
      (Array.isArray(record.joints) && record.joints.length > 0) ||
      isBodyFrame;
    const compiled = inside.body === undefined || !needsCompiled
      ? undefined
      : compiledByBody.get(inside.body);
    let droppedField: boolean = false;
    for (const name of Object.keys(record)) {
      const part: unknown = record[name];
      if (name === "location" || part === null || typeof part !== "object") continue;
      path.push(name);
      const own: unknown = name === "joints" && compiled !== undefined && Array.isArray(part)
        ? walkList(part, (joint) => {
            if (typeof joint !== "string") return walk(joint, inside);
            const resolvedJoint = controlOf(compiled, joint, inside);
            return resolvedJoint === undefined ? (omitInvalid ? OMIT : joint) : resolvedJoint.target;
          })
        : walk(part, inside);
      path.pop();
      if (own === OMIT) {
        droppedField = true;
        continue;
      }
      if (own !== part) {
        if (
          omitInvalid &&
          Array.isArray(part) &&
          part.length > 0 &&
          Array.isArray(own) &&
          own.length === 0 &&
          (name === "values" || name === "keys" || name === "joints")
        ) {
          droppedField = true;
          continue;
        }
        (changed ??= { ...record })[name] = own;
      }
    }
    if (droppedField) return OMIT;
    if (compiled !== undefined && isBodyFrame) {
      path.push("frame");
      const frame = frameOf(compiled, record.frame as string, inside);
      path.pop();
      if (frame === undefined) {
        if (!omitInvalid) return changed ?? item;
        if (inBodyStart) {
          const fallback: Record<string, unknown> = { ...(changed ?? record) };
          delete fallback.frame;
          delete fallback.at;
          return fallback;
        }
        return OMIT;
      }
      if (frame !== record.frame) return { ...(changed ?? record), frame };
      return changed ?? item;
    }
    if (compiled === undefined || typeof record.of !== "string") return changed ?? item;
    path.push("of");
    const control = controlOf(compiled, record.of, inside);
    let invalid: boolean = control === undefined;
    if (control !== undefined && "value" in record && !control.writable) {
      invalid = true;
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
    }
    path.pop();
    if (invalid) return omitInvalid ? OMIT : changed ?? item;
    return {
      ...(changed ?? record),
      of: control!.target,
      ...(record.axis === undefined && control!.axisId !== undefined
        ? { axis: control!.axisId }
        : {}),
    };
  }

  /** Read every item at its place. A list in which none changes stays the same object. */
  function walkList(list: readonly unknown[], read: (item: unknown) => unknown): readonly unknown[] {
    let changed: unknown[] | undefined;
    for (const [i, item] of list.entries()) {
      // A list of numbers, such as the points of a path, names nothing.
      if (item === null || typeof item === "number") {
        if (changed) changed.push(item);
        continue;
      }
      path.push(i);
      const own: unknown = read(item);
      path.pop();
      if (own === OMIT) {
        changed ??= list.slice(0, i);
        continue;
      }
      if (changed) changed.push(own);
      else if (own !== item) {
        changed = list.slice(0, i);
        changed.push(own);
      }
    }
    return changed ?? list;
  }

  function controlOf(
    compiled: IAutoMovieGeometryPartCompiled,
    name: string,
    { body: owner, sources }: IAround,
  ): IAutoMovieGeometryPartCompiled.IControl | undefined {
    if (Object.hasOwn(compiled.controls, name)) return compiled.controls[name]!;
    const available: readonly string[] = Object.keys(compiled.controls);
    const listed: string = available.length > 0 ? available.join(", ") : "none";
    errors.push({
      ...finding(
        "reference",
        [...segments, ...path],
        sources,
        name,
        "A public control of the body",
        `The body "${owner}" has no public control "${name}". Published controls: ${listed}.`,
        "Name a control that its part model exports.",
      ),
      feasible: { kind: "alternatives", values: available },
    });
    return undefined;
  }

  function frameOf(
    compiled: IAutoMovieGeometryPartCompiled,
    name: string,
    { body: owner, sources }: IAround,
  ): string | undefined {
    // 1. Outermost root link always keeps its name (`"root"`).
    if (name === compiled.rootLink) return compiled.rootLink;

    // 2. Outermost own joint links keep their plain names; nested joint paths (`child:joint`) are private.
    const ownLinks: ReadonlySet<string> = ownPublicLinks(compiled);
    if (ownLinks.has(name)) return name;

    // 3. Outermost public sites, excluding any site that clashes with a joint-driving control.
    const clashedSites: ReadonlySet<string> = clashedSiteNames(compiled);
    const hasControl: boolean = Object.hasOwn(compiled.controls, name);
    const drivesJoint: boolean = hasControl && compiled.controls[name]!.kind === "joint";
    if (Object.hasOwn(compiled.sites, name)) {
      if (clashedSites.has(name)) return undefined;
      if (drivesJoint) {
        errors.push(
          finding(
            "conflict",
            [...segments, ...path],
            sources,
            name,
            "Distinct names for a public site and a control that drives a joint",
            `The name "${name}" of "${owner}" is shared by a site and a control that drives a joint, so it has no public frame.`,
            "Give the site and the driving control distinct names.",
          ),
        );
        return undefined;
      }
      return name;
    }

    // 4. Site already omitted by declaration-level clash reports no second finding here.
    if (clashedSites.has(name)) return undefined;

    const available: readonly string[] = publicFrameNames(compiled, ownLinks, clashedSites);
    const listed: string = available.join(", ");

    // 5. Name held only by a control (no public site or public link).
    if (hasControl) {
      errors.push({
        ...finding(
          "reference",
          [...segments, ...path],
          sources,
          name,
          "A public site or public link of the body",
          `The name "${name}" of "${owner}" is only a control, not a public site or link. Published sites and links: ${listed}.`,
          "Name a public site or public link, or publish the target as a site.",
        ),
        feasible: { kind: "alternatives", values: available },
      });
      return undefined;
    }

    // 6. Unknown or private nested path.
    errors.push({
      ...finding(
        "reference",
        [...segments, ...path],
        sources,
        name,
        "A public site or public link of the body",
        `The body "${owner}" has no public site or link "${name}". Published sites and links: ${listed}.`,
        "Name a public site or public link that its part model exports.",
      ),
      feasible: { kind: "alternatives", values: available },
    });
    return undefined;
  }
}

/** Outermost part's own articulated joint links (excluding nested `child:joint` paths and `root`). */
function ownPublicLinks(compiled: IAutoMovieGeometryPartCompiled): ReadonlySet<string> {
  const extra = compiled as IAutoMovieGeometryPartCompiled & {
    readonly ownLinks?: readonly string[];
  };
  if (extra.ownLinks !== undefined) return new Set(extra.ownLinks);
  const links: Set<string> = new Set();
  for (const joint of compiled.joints) {
    if (joint.id !== compiled.rootLink && !joint.id.includes(":"))
      links.add(joint.id);
  }
  return links;
}

/** Site names omitted at declaration time due to a Table 2/3 name clash. */
function clashedSiteNames(compiled: IAutoMovieGeometryPartCompiled): ReadonlySet<string> {
  const extra = compiled as IAutoMovieGeometryPartCompiled & {
    readonly clashedSites?: readonly string[];
  };
  return extra.clashedSites !== undefined ? new Set(extra.clashedSites) : EMPTY_STRINGS;
}

/** Public frame names (outermost root link, own joint links and unclashed public sites). */
function publicFrameNames(
  compiled: IAutoMovieGeometryPartCompiled,
  ownLinks: ReadonlySet<string>,
  clashedSites: ReadonlySet<string>,
): readonly string[] {
  const names: Set<string> = new Set([compiled.rootLink, ...ownLinks]);
  for (const siteName of Object.keys(compiled.sites)) {
    if (clashedSites.has(siteName)) continue;
    const ctrl = Object.hasOwn(compiled.controls, siteName) ? compiled.controls[siteName] : undefined;
    if (ctrl !== undefined && ctrl.kind === "joint" && !ownLinks.has(siteName)) continue;
    names.add(siteName);
  }
  return [...names];
}

const EMPTY_STRINGS: ReadonlySet<string> = new Set();

/** A record whose fields are only known by name. */
type Fields = Readonly<Record<string, unknown>>;

/** What the records around a value say about it. */
interface IAround {
  readonly body: string | undefined;
  readonly sources: readonly IAutoMovieCompilerLocation[];
}
