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
import { preparePartReader } from "./preparePartReader";
import { projectPhysicalShapeToXY } from "./projectPhysicalShapeToXY";

/** Prepare the fixed wall, its cut and carried blockers for successive control states. */
export function preparePartOpeningPassage(
  opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
  extraBlockers: readonly IAutoMoviePhysicalShape[] = [],
): (state: Readonly<Record<string, number>>) => IAutoMovieResult<
  readonly (readonly [number, number])[][],
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
  null
> {
  const forwarded: ReadonlySet<string> = new Set(
    opening.controls.map(({ name }) => name),
  );
  const prepared = preparePartReader(opening.compiled, {
    ports: [],
    controls: [...forwarded],
  });
  const base: readonly IAutoMovieVector2[] = opening.basePassage.map(point);
  const { left, right, bottom, top } = bounds2D(base);
  const modelToWall = invertFrame(opening.mountFrameInModel);
  const worldToWall = invertFrame(opening.worldFrame);
  const window = { left, right, bottom, top };
  const carried = extraBlockers.map((shape) =>
    projectPhysicalShapeToXY(shape, worldToWall, window),
  );
  const fixed: ModelIssues = new ModelIssues();
  const passage = opening.passageSite === null
    ? [{ outer: [...base] }]
    : clip([{ outer: [...base] }], [{ outer: opening.cut.map(point) }], "intersection", fixed);

  return (state) => {
    const issues: ModelIssues = new ModelIssues();
    for (const name of Object.keys(state))
      if (!forwarded.has(name))
        issues.tell(
          "model.space",
          "reference",
          ["state", name],
          `The opening "${opening.path.join("/")}" forwards no control "${name}".`,
          name,
        );
    if (!prepared.success) issues.errors.push(...prepared.errors);
    if (!prepared.success || issues.errors.length > 0)
      return { success: false, value: null, errors: issues.errors };
    const solids = prepared.value.solids(state);
    if (!solids.success)
      return { success: false, value: null, errors: solids.errors };
    const blockers: IAutoMoviePlanarRegion[] = [];
    let near: number = -opening.wallThickness / 2;
    let far: number = opening.wallThickness / 2;
    for (const solid of solids.value) {
      const shape = projectPhysicalShapeToXY(solid, modelToWall, window);
      near = Math.min(near, shape.near);
      far = Math.max(far, shape.far);
      if (shape.ring.length >= 3) blockers.push({ outer: shape.ring });
    }
    for (const shape of carried)
      if (shape.near < far && shape.far > near && shape.ring.length >= 3)
        blockers.push({ outer: shape.ring });

    issues.errors.push(...fixed.errors);
    const free = blockers.length > 0 && passage.length > 0
      ? clip(passage, blockers, "difference", issues)
      : passage;
    if (issues.errors.length > 0)
      return { success: false, value: null, errors: issues.errors };
    return {
      success: true,
      value: free.flatMap(({ outer, holes = [] }) => [
        turned(outer, 1),
        ...holes.map((hole) => turned(hole, -1)),
      ]),
    };
  };

  function clip(
    first: readonly IAutoMoviePlanarRegion[],
    second: readonly IAutoMoviePlanarRegion[],
    rule: "intersection" | "difference",
    issues: ModelIssues,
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
