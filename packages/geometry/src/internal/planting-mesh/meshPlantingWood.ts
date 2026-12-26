import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMoviePlantingMeshPlan,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { AutoMovieGeometrySweep } from "../../geometry/sweep/AutoMovieGeometrySweep";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import * as AutoMovieGeometryMeshSweepOperations from "../../operations/AutoMovieGeometryMeshSweepOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IPlantingLimb } from "./IPlantingLimb";

const chordShares = AutoMovieGeometryMeshSweepOperations.chordShares;
const meshSweep = AutoMovieGeometrySweep.meshSweep;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Largest safe XYZ/index buffer length admitted by wood mesh allocation. */
const MAX_BUFFER_ELEMENTS: number = 0x0fffffff;
import { perpendicularFrame } from "../planting-growth/perpendicularFrame";
const normalize = AutoMovieGeometryVector3.normalize;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Sweep every limb into one mesh of the planned size.
 *
 * A limb whose base lies inside its parent leaves that end open. Texture `u`
 * takes the whole number of wraps nearest the limb's girth in metres, so no seam
 * shows: ProcThreeTree (68fe2ed, `src/grow.js` `limb`, `loops`).
 *
 * @reference [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree): the whole
 * wraps of the bark
 */
export function meshPlantingWood(
  limbs: readonly IPlantingLimb[],
  count: Pick<IAutoMoviePlantingMeshPlan.IPart, "vertices" | "triangles">,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  if (
    !Number.isSafeInteger(count.vertices) ||
    count.vertices < 0 ||
    !Number.isSafeInteger(count.triangles) ||
    count.triangles < 0 ||
    !Number.isSafeInteger(3 * count.vertices) ||
    !Number.isSafeInteger(3 * count.triangles) ||
    3 * count.vertices > MAX_BUFFER_ELEMENTS ||
    3 * count.triangles > MAX_BUFFER_ELEMENTS
  )
    return refuseGeometry(
      "mesh",
      "planned wood mesh size exceeds representable buffer capacity",
      { path: "$input.detail", value: count },
    );
  const positions: number[] = new Array<number>(3 * count.vertices);
  const normals: number[] = new Array<number>(3 * count.vertices);
  const uvs: number[] = new Array<number>(2 * count.vertices);
  const indices: number[] = new Array<number>(3 * count.triangles);
  const circles: Map<number, IAutoMovieVector2[]> = new Map();
  const warnings: IAutoMovieGeometryError[] = [];
  let vertex: number = 0;
  let slot: number = 0;
  for (const limb of limbs) {
    const { sides, points, radii }: IPlantingLimb = limb;
    const circle: IAutoMovieVector2[] = circles.get(sides) ?? circleOf(sides);
    circles.set(sides, circle);
    const rows: number[] = chordShares(points);
    const swept = meshSweep({
      sweep: {
        spine: {
          points,
          normal: perpendicularFrame(normalize(subtract(points[1]!, points[0]!))).u,
        },
        stations: [{ at: 0, section: { type: "polygon", points: circle } }],
        correspondence: "parameter",
        scale: rows.map((at: number, ring: number) => ({
          at,
          value: radii[ring]!,
        })),
      },
      rows,
      shading: "smooth",
    });
    const findings: IAutoMovieGeometryError[] = (swept.success ? [] : swept.errors).map((error) => ({
      ...error,
      reason: `limb "${limb.branches[0]!.id}": ${error.reason}`,
      path: "$input.plant.branches",
    }));
    if (swept.value === null) return { success: false, value: null, errors: findings };
    // A sharply bent limb is drawn as it grew.
    for (const finding of findings) warnings.push({ ...finding, severity: "warning" });
    const mesh: IAutoMovieMesh = swept.value;
    // The sweep writes its walls, then the cap at its start, then the other.
    const wall: number = points.length * (sides + 1);
    const corners: number = 6 * sides * (points.length - 1);
    const skipped: number = limb.rooted ? 0 : sides;
    const skippedCorners: number = limb.rooted ? 0 : 3 * (sides - 2);
    const wraps: number = Math.max(1, Math.round(2 * Math.PI * radii[0]!));
    const base: number = vertex;
    for (let from: number = 0; from < mesh.positions.length / 3; ++from) {
      if (from >= wall && from < wall + skipped) continue;
      for (let axis: number = 0; axis < 3; ++axis) {
        positions[3 * vertex + axis] = mesh.positions[3 * from + axis]!;
        normals[3 * vertex + axis] = mesh.normals![3 * from + axis]!;
      }
      uvs[2 * vertex] =
        from < wall ? ((from % (sides + 1)) / sides) * wraps : mesh.uvs![2 * from]!;
      uvs[2 * vertex + 1] = mesh.uvs![2 * from + 1]!;
      ++vertex;
    }
    for (let from: number = 0; from < mesh.indices!.length; ++from) {
      if (from >= corners && from < corners + skippedCorners) continue;
      const index: number = mesh.indices![from]!;
      indices[slot++] = base + index - (index < wall ? 0 : skipped);
    }
  }
  return {
    success: true,
    value: { positions, normals, uvs, indices, skin: null },
    ...(warnings.length && { warnings }),
  };
}

/** Corners of a unit circle's inscribed polygon, counterclockwise. */
function circleOf(sides: number): IAutoMovieVector2[] {
  return Array.from(
    { length: sides },
    (_: unknown, side: number): IAutoMovieVector2 => {
      const angle: number = (2 * Math.PI * side) / sides;
      return { x: cosBinary64(angle), y: sinBinary64(angle) };
    },
  );
}
