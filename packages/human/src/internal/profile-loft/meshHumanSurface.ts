import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryTolerance } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { composeHumanSkin } from "./composeHumanSkin";
import { keepOuterSkin } from "./keepOuterSkin";
import { addressHumanCutSites } from "./shared-topology/addressHumanCutSites";
import { collectHumanCutEdges } from "./shared-topology/collectHumanCutEdges";

/**
 * Mesh the joined and cut lofts, retaining every connected sheet by default.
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
 * @param accuracyMetres Greatest admitted displacement of a drawn skin point, in metres.
 */
export function meshHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use?: undefined,
  sheets?: "all" | "outer",
  accuracyMetres?: number,
): IHumanSurface;
/** Select the complete body's outer sheet before tracing its cuts. */
export function meshHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use: "deferNormals" | undefined,
  sheets?: "all" | "outer",
  accuracyMetres?: number,
): Omit<IHumanSurface, "normals">;
export function meshHumanSurface(
  assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use?: "deferNormals",
  sheets: "all" | "outer" = "all",
  accuracyMetres: number = HUMAN_SKIN_ACCURACY,
): Omit<IHumanSurface, "normals"> {
  const { tree, mirror, used, notes: composeNotes } = composeHumanSkin(assembly, sketches);
  const sites = addressHumanCutSites(tree);
  // Geometry accepts one distance for every face of the composition.
  // Include both sides of an asymmetric drawing and every active cutter.
  const reference = loftReference(used, sketches);
  if (!(accuracyMetres > 0 && Number.isFinite(accuracyMetres)))
    throw new RangeError("Skin accuracy must be positive and finite in metres.");
  const tolerance = Math.min(
    accuracyMetres * 1000,
    AutoMovieGeometryTolerance.positionTolerance(reference.extent),
  );
  const { turned, faces, crumbs, positions, normals, indices, owners, partners, parts: keys, charts, contour } =
    AutoMovieGeometryLoftAssembly.mesh(sites.tree, mirror, tolerance);
  if (!faces) throw new RangeError("The loft supplied no face bound for the requested distance.");
  const parts = sites.names.size ? keys.map((key) => sites.names.get(key) ?? key) : keys;
  if (partners && sites.names.size) {
    // Geometry copies each original into the reflected half and chooses
    // the first matching solid and frame there. A repeated occurrence
    // needs the matching child of the same reflected operation.
    const index = new Map(keys.map((key, i) => [key, i]));
    for (let v = 0; v < partners.length; ++v) {
      const other = partners[v]!;
      if (other <= v || partners[other] !== v) continue;
      const twin = sites.twins.get(keys[owners[v]!]!);
      const target = twin === undefined ? undefined : index.get(twin);
      if (target !== undefined && parts[target] === parts[owners[other]!]) owners[other] = target;
    }
  }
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
  if (faces.open.count) {
    const { within, open, farthest } = faces;
    const corner = open.at ? ` First face corner at ${say(open.at)}.` : "";
    const sample = farthest.at
      ? ` Largest sampled absolute field reading ${farthest.distance} mm at ${say(farthest.at)}.` : "";
    notes.push({
      node: "skin",
      contract: "a proved distance bound from every loft face to the joined surface",
      detail: `The ${within} mm bound was unproved for ${open.count} faces before trimming and sealing. ` +
        `Reference extent ${reference.extent} mm on ${reference.name}.${corner}${sample}`,
    });
  }
  if (faces.missed.count) {
    const { within, missed } = faces;
    const first = missed.at ? ` First near ${missed.at.join(", ")} mm left, up and forward.` : "";
    const side = mirror ? " Only one side was sampled." : "";
    notes.push({
      node: "skin",
      contract: "a nearby triangle for each sampled place on the joined surface",
      detail: `At ${missed.count} sampled places the joined surface was proved farther than ${within} mm ` +
        `from every triangle before trimming and sealing.${first}${side} Coverage between samples is unknown.`,
    });
  }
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
  const drawing = {
    indices, owners, parts, charts,
    notes,
    loftFaces: faces,
    ...(contour !== undefined && { contour }),
    positions: turn(positions, 0.001),
    // Sealing changes the surface. Its final normals come from the moved triangles.
    ...(use !== "deferNormals" && { normals: turn(normals, 1) }),
  };
  // Use the retained triangles and their own compacted physical IDs.
  // A discarded sheet may touch the survivor at an isolated point.
  const surface = sheets === "outer" ? keepOuterSkin(drawing) : drawing;
  const cuts = collectHumanCutEdges(tree, keys, surface, surface.indices, sites);
  return cuts.length ? { ...surface, net: { rims: {}, splits: [], cuts } } : surface;
}

/** Smallest local extent of the original participating drawings, in millimetres. */
function loftReference(
  used: ReadonlySet<string>, sketches: Readonly<Record<string, IHumanSkinSketch>>,
): { name: string; extent: number } {
  let reference: { name: string; extent: number } | undefined;
  for (const name of used) {
    const { start, end, rows, half } = sketches[name]!;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity;
    let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    const include = ([x, y, z]: readonly [number, number, number]): void => {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      z0 = Math.min(z0, z);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
      z1 = Math.max(z1, z);
    };
    if (start) include(start);
    for (const row of rows) for (const point of row) include(point);
    if (end) include(end);
    const span = Math.max(x1 - x0, y1 - y0, z1 - z0);
    const extent = span === 0 && half !== undefined ? 2 * half : span;
    if (!(extent > 0 && Number.isFinite(extent)))
      throw new RangeError(`Missing positive local extent in millimetres for ${name}.`);
    if (!reference || extent < reference.extent) reference = { name, extent };
  }
  if (!reference) throw new RangeError("No drawing supplies a local extent for the loft.");
  return reference;
}
