import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";
import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IPatchMesh } from "./IPatchMesh";
import type { IPatchRim } from "./IPatchRim";
import type { IPatchStep } from "./IPatchStep";
import type { IPatchSystems } from "./IPatchSystems";
import { keepPatchSystem } from "./keepPatchSystem";
import { measurePatchErrors } from "./measurePatchErrors";
import { measurePatchMove } from "./measurePatchMove";
import { patchNormals } from "./patchNormals";
import { readPatchRim } from "./readPatchRim";
import { refinePatchMesh } from "./refinePatchMesh";
import { roughenPatch } from "./roughenPatch";
import { sizePatchEdges } from "./sizePatchEdges";
import { smoothPatch } from "./smoothPatch";
import { spanPatchBoundaries } from "./spanPatchBoundaries";

/**
 * Steps from the first triangulation to a mesh whose normals can be read. Each
 * draws the patch together, so more of them would start it from a neck too thin
 * to widen again.
 */
const ROUGH_STEPS: number = 2;

/** Steps in which the mesh still follows the surface at each refinement. */
const MESH_STEPS: number = 2;

/**
 * Damping of the first step and the least, times the squared extent. A wave as
 * long as the extent has the energy of the damping `(2 pi)^2`, about 40, so the
 * least hardly slows it and the first holds it to a fraction of its way.
 */
const FIRST_DAMPING: number = 400;
const LEAST_DAMPING: number = 4;

/**
 * A mesh is settled when a step moves it by this share of the deviation. The
 * slowest wave, of energy 40, keeps the share `400 / (400 + 40)` of its way in
 * a step at the first damping, so all steps after one of length `m` go `10 m`
 * at most, and less as the damping falls. A sixteenth leaves that within the
 * deviation. Where turned triangles raised the damping above the first, more can
 * be left, and the move at the next refinement shows it.
 */
const SETTLED_SHARE: number = 1 / 16;

/**
 * Longest edge as a share of the extent. Curvature asks for no edge where the
 * patch is flat, and a wave as long as the extent needs four edges to have both
 * its crest and its trough.
 */
const LONGEST_EDGE_SHARE: number = 1 / 4;

/**
 * Lay a smooth surface between closed boundaries.
 *
 * A first triangulation of the boundary points gives the topology. The surface
 * then settles by {@link smoothPatch} while the mesh is brought to the edge
 * lengths its curvature asks for. The edges are divided by the root of two, and
 * the surface settled again, until that moves it by less than the deviation.
 * The error of the linear elements falls with the square of the edge, so what
 * remains is about as large as the last move.
 *
 * Between some boundaries no smooth surface stands, as no film does between two
 * rings that are far apart. Then the last mesh is given with that finding.
 *
 * @returns The patch, or null where the boundaries bound none.
 */
export function layPatch(
  input: IAutoMovieSurfacePatch.IInput,
): IAutoMovieResult<
  IAutoMovieSurfacePatch.IPatch,
  IAutoMovieGeometryError,
  IAutoMovieSurfacePatch.IPatch | null
> {
  const { boundaries, deviation, vertices } = input;
  const refuse = (reason: string, value: unknown) =>
    refuseGeometry("surface", reason, { path: "$input.boundaries", value });
  if (boundaries.length === 0 || boundaries.some((b) => b.length < 3))
    return refuse(
      "a patch needs at least one boundary, each of at least three segments",
      boundaries.map((b) => b.length),
    );
  if (!(deviation > 0) || !Number.isFinite(deviation))
    return refuseGeometry("surface", "the deviation of a patch is positive", {
      path: "$input.deviation",
      value: deviation,
    });
  const span: number[] | null = spanPatchBoundaries(boundaries);
  if (span === null)
    return refuse(
      "no triangulation between these boundaries is an oriented surface; each must have the patch on its left and none may cross itself",
      null,
    );
  const rim: IPatchRim = readPatchRim(boundaries);
  const fixed: number = rim.next.length;
  let mesh: IPatchMesh = {
    positions: boundaries.flat().flatMap((segment) => segment.start),
    triangles: span,
    fixed,
  };
  const extent: number = Math.max(
    ...[0, 1, 2].map((d) => {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let v: number = 0; v < fixed; ++v) {
        low = Math.min(low, mesh.positions[3 * v + d]!);
        high = Math.max(high, mesh.positions[3 * v + d]!);
      }
      return high - low;
    }),
  );
  const refine = (fine: number): boolean => {
    const sizes: Float64Array = sizePatchEdges(
      mesh,
      rim,
      deviation,
      extent * LONGEST_EDGE_SHARE,
      fine,
    );
    return refinePatchMesh(mesh, (v) => sizes[v]!, vertices);
  };
  // The damping starts where it outweighs all but the shortest waves and is
  // halved with each step down to the energy of a wave as long as the patch.
  const least: number = LEAST_DAMPING / (extent * extent);
  let damping: number = FIRST_DAMPING / (extent * extent);
  const systems: IPatchSystems = {
    bend: keepPatchSystem(),
    gauss: keepPatchSystem(),
  };
  /** Step once; a step that would turn a triangle asks for a new mesh first. */
  const smooth = (fine: number): number | null => {
    const step: IPatchStep | null = smoothPatch(mesh, rim, damping, systems);
    if (step === null) return null;
    if (step.damping > damping) {
      damping = step.damping;
      refine(fine);
      return Infinity;
    }
    damping = Math.max(least, damping / 2);
    return step.moved;
  };
  /** Settle on one mesh; false when the steps do not shrink. */
  const settle = (fine: number): boolean => {
    for (let step: number = 0; step < MOST_STEPS; ++step) {
      const moved: number | null = smooth(fine);
      if (moved === null) return false;
      if (moved <= deviation * SETTLED_SHARE) return true;
    }
    return false;
  };
  const failed = (): IAutoMovieResult.IFailure<
    IAutoMovieSurfacePatch.IPatch,
    IAutoMovieGeometryError
  > => ({
    success: false,
    value: describe(null),
    errors: [
      missGeometry(
        "surface",
        "the surface between these boundaries does not settle: its curvature grows without a bound; the patch is given as it stood",
        {
          path: "$input.boundaries",
          value: null,
          expected: "Boundaries between which a smooth surface stands.",
          fix: "Bring the boundaries nearer to each other or continue their tangents.",
        },
      ),
    ],
  });
  for (let step: number = 0; step < ROUGH_STEPS; ++step) {
    refine(1);
    if (!roughenPatch(mesh, rim)) return failed();
  }
  let moved: number = Infinity;
  for (let fine: number = 1;; fine *= Math.SQRT1_2) {
    const before: IPatchMesh = { ...mesh, positions: [...mesh.positions] };
    let ample: boolean = true;
    for (let step: number = 0; step < MESH_STEPS; ++step) {
      ample = refine(fine) && ample;
      if (smooth(fine) === null) return failed();
    }
    if (!settle(fine)) return failed();
    if (fine < 1) moved = measurePatchMove(before, mesh);
    if (moved <= deviation || !ample) break;
    mesh = { ...mesh, triangles: [...mesh.triangles] };
  }
  return { success: true, value: describe(moved === Infinity ? null : moved) };

  /** The present mesh with its normals and errors. */
  function describe(reached: number | null): IAutoMovieSurfacePatch.IPatch {
    const normals: number[] = [...patchNormals(mesh.positions, mesh.triangles)];
    for (let v: number = 0; v < fixed; ++v)
      if (rim.order[v]! > 0)
        for (let d: number = 0; d < 3; ++d)
          normals[3 * v + d] = rim.normals[3 * v + d]!;
    return {
      positions: mesh.positions,
      indices: mesh.triangles,
      normals,
      errors: {
        deviation: reached,
        ...measurePatchErrors(boundaries, mesh, rim),
      },
    };
  }
}

/** Steps on one mesh before the iteration counts as failed. */
const MOST_STEPS: number = 20;
