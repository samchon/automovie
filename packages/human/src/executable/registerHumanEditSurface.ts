import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Compare the neutral editor surface to the corresponding indexed part
 * before using its vertex and face addresses. The column-major registration
 * maps centimetres to millimetres. Retain the reference axes and winding.
 * This registration says nothing about bind transforms or anatomical sides.
 */
export function registerHumanEditSurface(
  edit: {
    readonly unit: string;
    readonly pose: string;
    readonly vertices: readonly (readonly number[])[];
    readonly triangles: readonly (readonly number[])[];
  },
  registration: { readonly units: string; readonly frame: string; readonly sourceToRegistered: readonly number[] },
  reference: Pick<IAutoMovieMesh, "positions" | "indices">,
  toleranceMm: number,
): { positions: number[]; indices: number[]; maximumMm: number; reversed: boolean } {
  const matrix = registration.sourceToRegistered;
  if (edit.unit !== "editor_centimetres" || edit.pose !== "native_neutral_edit_render_mesh_not_retargeted" ||
      registration.units !== "mm" || registration.frame !== "reference-neutral-forward-X-up-Y-lateral-Z")
    throw new RangeError("Expected neutral editor geometry and its registered surface chart.");
  if (matrix.length !== 16 || !matrix.every(Number.isFinite) ||
      matrix[3] !== 0 || matrix[7] !== 0 || matrix[11] !== 0 || matrix[15] !== 1 ||
      !Number.isFinite(toleranceMm) || toleranceMm < 0)
    throw new RangeError("Invalid affine registration or distance bound.");
  const { positions, indices } = reference;
  if (!indices?.length || indices.length !== 3 * edit.triangles.length ||
      !positions.length || positions.length !== 3 * edit.vertices.length)
    throw new RangeError("The two surface address spaces differ.");
  let maximumMm: number = 0;
  for (const [i, vertex] of edit.vertices.entries()) {
    if (vertex.length !== 3 || !vertex.every(Number.isFinite))
      throw new RangeError(`Invalid editor vertex ${i}.`);
    let squared: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const mm: number = matrix[axis]! * vertex[0]! + matrix[axis + 4]! * vertex[1]! +
        matrix[axis + 8]! * vertex[2]! + matrix[axis + 12]!;
      const residual: number = mm - positions[3 * i + axis]! * 1000;
      squared += residual * residual;
    }
    const distance: number = Math.sqrt(squared);
    if (!Number.isFinite(distance) || distance > toleranceMm)
      throw new RangeError(`Vertex ${i} disagrees by ${distance} mm.`);
    maximumMm = Math.max(maximumMm, distance);
  }
  let reversed: boolean | undefined;
  for (const [face, triangle] of edit.triangles.entries()) {
    if (triangle.length !== 3 || new Set(triangle).size !== 3 ||
        triangle.some((index) => !Number.isInteger(index) || index < 0 || index >= edit.vertices.length))
      throw new RangeError(`Invalid editor face ${face}.`);
    const first: number = triangle.indexOf(indices[face * 3]!);
    const flip: boolean = triangle[(first + 1) % 3] !== indices[face * 3 + 1];
    if (first < 0 || triangle[(first + (flip ? 2 : 1)) % 3] !== indices[face * 3 + 1] ||
        triangle[(first + (flip ? 1 : 2)) % 3] !== indices[face * 3 + 2] ||
        (reversed !== undefined && reversed !== flip))
      throw new RangeError(`Incompatible triangle correspondence at face ${face}.`);
    reversed = flip;
  }
  return { positions: [...positions], indices: [...indices], maximumMm, reversed: reversed! };
}
