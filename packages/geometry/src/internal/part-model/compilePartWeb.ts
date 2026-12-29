import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMoviePartWeb,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { identity } from "../rigid-transforms/transform/identity";
import type { IPartWebSpec } from "./IPartWebSpec";
import { partLook } from "./partLook";
import { preparePartWebMesh } from "./preparePartWebMesh";

/**
 * Validate and compile one assembly web declaration into its drawn-only double-sided
 * rest-pose mesh, appearance, and link-anchored strip specification.
 *
 * A web carries no solid, no mass, and no contact. Lines with unequal place counts
 * or unresolved port references are reported at their authoring paths.
 */
export function compilePartWeb(
  webName: string,
  partId: string,
  web: IAutoMoviePartWeb,
  resolvePlace: (
    place: IAutoMoviePartWeb.IPlace,
    placePath: readonly (string | number)[],
  ) => IPartWebSpec.IAnchor | null,
  localLinkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  path: readonly (string | number)[],
  issues: ModelIssues,
): {
  readonly spec: IPartWebSpec;
  readonly mesh: IAutoMovieMesh;
  readonly material: IAutoMovieMaterial | null;
  readonly unstated: readonly ("color" | "roughness")[];
} | null {
  const lines: readonly (readonly IAutoMoviePartWeb.IPlace[])[] = web.lines;
  if (lines.length < 2) {
    issues.tell(
      "model.web",
      "range",
      [...path, "lines"],
      `Web "${webName}" requires at least two lines of places; received ${lines.length}.`,
      lines.length,
    );
    return null;
  }
  const cols: number = lines[0]!.length;
  if (cols < 2) {
    issues.tell(
      "model.web",
      "range",
      [...path, "lines", 0],
      `Web "${webName}" line 0 requires at least two places; received ${cols}.`,
      cols,
    );
    return null;
  }
  let validShape: boolean = true;
  for (let r: number = 1; r < lines.length; ++r) {
    if (lines[r]!.length !== cols) {
      issues.tell(
        "model.web",
        "range",
        [...path, "lines", r],
        `Web "${webName}" line ${r} has ${lines[r]!.length} places; expected ${cols} to match line 0.`,
        lines[r]!.length,
      );
      validShape = false;
    }
  }
  if (!validShape) return null;

  const anchors: IPartWebSpec.IAnchor[] = [];
  let resolvedAll: boolean = true;
  for (let r: number = 0; r < lines.length; ++r) {
    const row = lines[r]!;
    for (let c: number = 0; c < cols; ++c) {
      const anchor: IPartWebSpec.IAnchor | null = resolvePlace(row[c]!, [
        ...path,
        "lines",
        r,
        c,
      ]);
      if (anchor === null) {
        resolvedAll = false;
        continue;
      }
      anchors.push(anchor);
    }
  }
  if (!resolvedAll) return null;

  const spec: IPartWebSpec = {
    name: webName,
    partId,
    rows: lines.length,
    cols,
    closed: web.closed === true,
    smooth: web.smooth === true,
    anchors,
    path,
  };
  const evaluator = preparePartWebMesh(spec);
  const mesh: IAutoMovieMesh = evaluator.evaluate(
    (link: string): IAutoMovieTransform => localLinkFrames.get(link) ?? identity(),
  );

  // Use a neutral non-physical placeholder box solely for partLook appearance resolution.
  const look = partLook(
    {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.001 },
      ...(web.material !== undefined ? { material: web.material } : {}),
      ...(web.color !== undefined ? { color: web.color } : {}),
      ...(web.roughness !== undefined ? { roughness: web.roughness } : {}),
      ...(web.opacity !== undefined ? { opacity: web.opacity } : {}),
    },
    issues,
    path,
  );

  return {
    spec,
    mesh,
    material: look.material,
    unstated: look.unstated,
  };
}
