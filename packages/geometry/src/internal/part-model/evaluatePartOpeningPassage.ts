import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import type { IProjectedPhysicalShape } from "./IProjectedPhysicalShape";
import { preparePartReader } from "./preparePartReader";
import { projectPhysicalShapeToXY } from "./projectPhysicalShapeToXY";

/**
 * Give the polygons of an opening that stay free in one state of its controls, in the plane
 * of the wall, metres (`+X` across, `+Y` up). Controls that `state` leaves out stand at home.
 *
 * The solids of the opening's own model are seen along the depth of the wall, so a leaf
 * that stands open still covers its thickness. A blocker in world coordinates counts where
 * it reaches the depth of the wall or of those solids. A carried object elsewhere in the
 * room leaves the opening free.
 *
 * Outer rings run against the clock and holes with it. A blocked opening gives an empty
 * list, and a state that the model does not admit gives `null` with its findings.
 */
export function evaluatePartOpeningPassage(
  opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
  state: Readonly<Record<string, number>>,
  extraBlockers: readonly IAutoMoviePhysicalShape[] = [],
): IAutoMovieResult<
  readonly (readonly [number, number])[][],
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
  null
> {
  const issues: ModelIssues = new ModelIssues();
  const forwarded: ReadonlySet<string> = new Set(
    opening.controls.map(({ name }) => name),
  );
  for (const name of Object.keys(state))
    if (!forwarded.has(name))
      issues.tell(
        "model.space",
        "reference",
        ["state", name],
        `The opening "${opening.path.join("/")}" forwards no control "${name}".`,
        name,
      );
  const prepared = preparePartReader(opening.compiled, {
    ports: [],
    controls: [...forwarded],
  });
  if (!prepared.success) issues.errors.push(...prepared.errors);
  if (!prepared.success || issues.errors.length > 0)
    return { success: false, value: null, errors: issues.errors };
  const solids = prepared.value.solids(state);
  if (!solids.success)
    return { success: false, value: null, errors: solids.errors };

  const base: readonly IAutoMovieVector2[] = opening.basePassage.map(point);
  const { left, right, bottom, top } = bounds2D(base);
  const modelToWall = invertFrame(opening.mountFrameInModel);
  const own: readonly IProjectedPhysicalShape[] = solids.value.map((shape) =>
    projectPhysicalShapeToXY(shape, modelToWall, { left, right, bottom, top }),
  );
  const half: number = opening.wallThickness / 2;
  const near: number = own.reduce((least, shape) => Math.min(least, shape.near), -half);
  const far: number = own.reduce((most, shape) => Math.max(most, shape.far), half);
  const worldToWall = invertFrame(opening.worldFrame);
  const extraWindow = { near, far, left, right, bottom, top };
  const carried: readonly IProjectedPhysicalShape[] = extraBlockers
    .map((shape) => projectPhysicalShapeToXY(shape, worldToWall, extraWindow))
    .filter((shape) => shape.ring.length >= 3 && shape.near < far && shape.far > near);

  const blockers: IAutoMoviePlanarRegion[] = [];
  for (const shape of own) {
    if (
      shape.ring.length >= 3 &&
      shape.left < right &&
      shape.right > left &&
      shape.bottom < top &&
      shape.top > bottom
    ) {
      blockers.push({ outer: shape.ring });
    }
  }
  for (const shape of carried) {
    if (
      shape.ring.length >= 3 &&
      shape.left < right &&
      shape.right > left &&
      shape.bottom < top &&
      shape.top > bottom
    ) {
      blockers.push({ outer: shape.ring });
    }
  }

  let free: readonly IAutoMoviePlanarRegion[] = [{ outer: [...base] }];
  // The wall stands wherever the site of the passage reaches past the cut.
  if (opening.passageSite !== null)
    free = clip(free, [{ outer: opening.cut.map(point) }], "intersection");
  if (blockers.length > 0 && free.length > 0)
    free = clip(free, blockers, "difference");
  if (issues.errors.length > 0)
    return { success: false, value: null, errors: issues.errors };
  return {
    success: true,
    value: free.flatMap(({ outer, holes = [] }) => [
      turned(outer, 1),
      ...holes.map((hole) => turned(hole, -1)),
    ]),
  };

  function clip(
    first: readonly IAutoMoviePlanarRegion[],
    second: readonly IAutoMoviePlanarRegion[],
    rule: "intersection" | "difference",
  ): readonly IAutoMoviePlanarRegion[] {
    const combined = combinePlanarRegions(first, second, rule);
    if (combined.success) return combined.value;
    for (const { reason } of combined.errors)
      issues.tell("model.space", "range", ["passage"], reason);
    return first;
  }
}

function point([x, y]: readonly [number, number]): IAutoMovieVector2 {
  return { x, y };
}

function bounds2D(
  ring: readonly IAutoMovieVector2[],
): { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number } {
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (let i: number = 0; i < ring.length; ++i) {
    const { x, y } = ring[i]!;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < bottom) bottom = y;
    if (y > top) top = y;
  }
  return { left, right, bottom, top };
}

/** The ring against the clock for a positive `sign`, and with it for a negative one. */
function turned(
  ring: readonly IAutoMovieVector2[],
  sign: 1 | -1,
): (readonly [number, number])[] {
  const row = ring.map(({ x, y }): readonly [number, number] => [x, y]);
  return measurePlanarArea(ring) * sign < 0 ? row.reverse() : row;
}
