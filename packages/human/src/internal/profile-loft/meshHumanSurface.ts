import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { composeHumanSkin } from "./composeHumanSkin";

/**
 * Mesh the joined and cut lofts, retaining every connected sheet.
 *
 * An isolated pair can consist of two separate solids. Only the complete
 * skin has a single outer sheet. The notes name unused parts, turned faces and
 * the pieces too small to be meshed.
 *
 * @param sketches Every part that the assembly names, on the person, in millimetres: left, up and forward.
 *   A paired part is the left one, and its reflection is the right one unless a
 *   part of its name with `.right` stands beside it. That one is drawn in the
 *   mirror, as a left part. Supply all sketches even for a partial assembly:
 *   the person's symmetry and the widths of the joins depend on them.
 */
export function meshHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
): IHumanSurface;
export function meshHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use: "deferNormals" | undefined,
): Omit<IHumanSurface, "normals">;
export function meshHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use?: "deferNormals",
): Omit<IHumanSurface, "normals"> {
  const { tree, mirror, used, notes: composeNotes } = composeHumanSkin(assembly, sketches);
  const { turned, crumbs, positions, normals, indices, owners, parts, charts, contour } = AutoMovieGeometryLoftAssembly.mesh(
    tree,
    mirror,
  );
  const say = (at: readonly number[]): string => `${at.map((v) => v.toFixed(1)).join(", ")} mm left, up and forward`;
  const notes: IAutoMovieConstructionDiagnostic[] = [
    ...Object.keys(sketches).filter((
      name,
    ) => !used.has(name)).map(
      (node): IAutoMovieConstructionDiagnostic => ({
        node,
        contract: "every part in the skin",
        detail: "The part was sketched, and the assembly of the skin does not name it.",
      }),
    ),
    ...composeNotes,
  ];
  if (turned.at)
    notes.push({
      node: "skin",
      contract: "every face of the skin looks outwards",
      detail: `${turned.count} faces of the skin lie turned over, one of them ${say(turned.at)}.`,
    });
  if (crumbs.at)
    notes.push({
      node: "skin",
      contract: "one piece of skin",
      detail: `${crumbs.count} loose pieces or cavities smaller than a cell of the mesh are left out, one of them ${say(crumbs.at)}.`,
    });
  // Millimetres left, up, forward become metres forward, up, right.
  const turn = (source: Float64Array, scale: number): Float64Array => {
    const out: Float64Array = new Float64Array(source.length);
    for (let i = 0; i < source.length; i += 3) {
      out[i] = scale * source[i + 2]!;
      out[i + 1] = scale * source[i + 1]!;
      out[i + 2] = -scale * source[i]!;
    }
    return out;
  };
  return {
    indices, owners, parts, charts,
    notes,
    ...(contour !== undefined && { contour }),
    positions: turn(positions, 0.001),
    // Sealing changes the surface. Its final normals come from the moved triangles.
    ...(use !== "deferNormals" && { normals: turn(normals, 1) }),
  };
}
