import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { preparePartReader } from "./preparePartReader";
import { projectPhysicalShapeToXY } from "./projectPhysicalShapeToXY";
import { setOwnProperty } from "./setOwnProperty";

/** Prepare the fixed wall, its cut and carried blockers for successive control states. */
export function preparePartOpeningPassage(
  opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
  extraBlockers: readonly IAutoMoviePhysicalShape[] = [],
): (state: Readonly<Record<string, number>>) => IAutoMovieResult<
  readonly (readonly [number, number])[][],
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
  readonly (readonly [number, number])[][] | null
> {
  const forwarded: ReadonlySet<string> = new Set(
    opening.controls.map(({ name }) => name),
  );
  const compiled = opening.compiled;
  const prepared = preparePartReader(compiled, {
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
  // A root link is stationary, but its form can still change with a channel.
  const changing = new Set<string>();
  for (const { form } of compiled.forms ?? [])
    for (const id of form.replace) changing.add(id);
  const fixedShapeSet: Set<IAutoMoviePhysicalShape> = new Set();
  const fixedBlockers: IAutoMoviePlanarRegion[] = [];
  let fixedNear: number = -opening.wallThickness / 2;
  let fixedFar: number = opening.wallThickness / 2;
  for (const [partId, shapes] of Object.entries(compiled.solids)) {
    const link: string = Object.hasOwn(compiled.links, partId)
      ? compiled.links[partId]! : compiled.rootLink;
    if (link !== compiled.rootLink || changing.has(partId)) continue;
    for (const shape of shapes) {
      fixedShapeSet.add(shape);
      const projected = projectPhysicalShapeToXY(shape, modelToWall, window);
      fixedNear = Math.min(fixedNear, projected.near);
      fixedFar = Math.max(fixedFar, projected.far);
      if (projected.ring.length >= 3) fixedBlockers.push(blocker(projected.ring));
    }
  }
  const fixed: ModelIssues = new ModelIssues();
  const passage = opening.passageSite === null
    ? [{ outer: [...base] }]
    : clip([{ outer: [...base] }], [{ outer: opening.cut.map(point) }], "intersection", fixed);

  return (state) => {
    const issues: ModelIssues = new ModelIssues();
    const knownState: Record<string, number> = {};
    for (const [name, val] of Object.entries(state)) {
      if (!forwarded.has(name))
        issues.tell(
          "model.space",
          "reference",
          ["state", name],
          `The opening "${opening.path.join("/")}" forwards no control "${name}".`,
          name,
        );
      else setOwnProperty(knownState, name, val);
    }
    if (!prepared.success) issues.errors.push(...prepared.errors);
    issues.errors.push(...fixed.errors);
    if (prepared.value === null)
      return { success: false, value: null, errors: issues.errors,
        ...(prepared.warnings && { warnings: prepared.warnings }) };
    const solids = prepared.value.solids(knownState);
    const warnings = prepared.warnings || solids.warnings
      ? { warnings: [...(prepared.warnings ?? []), ...(solids.warnings ?? [])] }
      : {};
    const errors: IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>[] = [
      ...issues.errors,
      ...(solids.success ? [] : solids.errors),
    ];
    if (solids.value === null || fixed.errors.length > 0)
      return { success: false, value: null, errors, ...warnings };
    const blockers: IAutoMoviePlanarRegion[] = fixedBlockers.length > 0 ? [...fixedBlockers] : [];
    let near: number = fixedNear;
    let far: number = fixedFar;
    for (const solid of solids.value) {
      if (fixedShapeSet.has(solid)) continue;
      const shape = projectPhysicalShapeToXY(solid, modelToWall, window);
      near = Math.min(near, shape.near);
      far = Math.max(far, shape.far);
      if (shape.ring.length >= 3) blockers.push(blocker(shape.ring));
    }
    for (const shape of carried)
      if (shape.near < far && shape.far > near && shape.ring.length >= 3)
        blockers.push(blocker(shape.ring));

    const clipIssues: ModelIssues = new ModelIssues();
    const free = blockers.length > 0 && passage.length > 0
      ? clip(passage, blockers, "difference", clipIssues)
      : passage;
    if (clipIssues.errors.length > 0)
      return { success: false, value: null, errors: [...errors, ...clipIssues.errors], ...warnings };
    const polygons: readonly (readonly [number, number])[][] = free.flatMap(
      ({ outer, holes = [] }) => [
        turned(outer, 1),
        ...holes.map((hole) => turned(hole, -1)),
      ],
    );
    if (errors.length > 0)
      return { success: false, value: polygons, errors, ...warnings };
    return { success: true, value: polygons, ...warnings };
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

const outline = prepareVertices("x", "y");

/**
 * Corners separated along the viewing axis may project to two roundings of
 * one tip. Enclose the short edge with an outward point at the clipping
 * resolution. Keeping the original vertices in the hull prevents a narrower
 * shadow. If the edge survives, the ordinary ring check still reports it.
 */
function blocker(ring: readonly IAutoMovieVector2[]): IAutoMoviePlanarRegion {
  const rounding = planarRounding(ring, "x", "y");
  let points: IAutoMovieVector2[] | undefined;
  for (let i = 0; i < ring.length; ++i) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = hypotBinary64(dx, dy);
    if (length === 0 || length > rounding) continue;
    // The short edge itself may point in a rounding-dependent direction.
    // Bisect the outward normals of the two adjoining sides instead.
    const previous = ring[(i + ring.length - 1) % ring.length]!;
    const next = ring[(i + 2) % ring.length]!;
    const incoming = hypotBinary64(a.x - previous.x, a.y - previous.y);
    const outgoing = hypotBinary64(next.x - b.x, next.y - b.y);
    if (incoming <= rounding || outgoing <= rounding) continue;
    const nx = (a.y - previous.y) / incoming + (next.y - b.y) / outgoing;
    const ny = (previous.x - a.x) / incoming + (b.x - next.x) / outgoing;
    const norm = hypotBinary64(nx, ny);
    if (norm === 0) continue;
    (points ??= [...ring]).push({
      x: a.x + dx / 2 + (nx / norm) * rounding,
      y: a.y + dy / 2 + (ny / norm) * rounding,
    });
  }
  return { outer: points ? outline(points) : ring };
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
