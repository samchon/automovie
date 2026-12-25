import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IAutoMovieGeometryRealization } from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";
import { indexConstructionSurfaces } from "./indexConstructionSurfaces";

/**
 * Resolve every owner once against the committed body. Retain only the raw
 * mesh and one occurrence per owner after the construction returns. Names
 * locate candidates. The registered evaluator must match by identity.
 * `registered` holds the drawn body's owners in the order of `mesh.owners`.
 */
export function prepareConstructionVertexReader(
  mesh: IAutoMovieConstructionRealization.IMesh,
  body: IAutoMovieSolidBody.IPublished,
  surfaces: readonly IAutoMovieSolidSurface[],
  registered: readonly IAutoMovieSolidMesh.IOwner[],
  sources: IConstructionVertexTrace["sources"],
): NonNullable<IConstructionVertexTrace["read"]> {
  const generation: symbol = Symbol();
  const faces: Map<string, number | null> = new Map();
  for (const [ordinal, face] of body.faces.entries())
    faces.set(face.chain, faces.has(face.chain) ? null : ordinal);
  const authorities: ReturnType<typeof indexConstructionSurfaces> = indexConstructionSurfaces(
    surfaces,
  );
  type Binding = Pick<IAutoMovieGeometryRealization.IVertex, "owner" | "face" | "declaration" | "orientation">;
  const owners: (Binding | null)[] = mesh.owners.map((
    name: string,
    owner: number,
  ): Binding | null => {
    const face: number | null | undefined = faces.get(name);
    const authority: IAutoMovieSolidSurface | null | undefined = authorities.get(name);
    if (
      face === undefined || face === null || !authority || registered[owner]!.surface !== authority
    )
      return null;
    return {
      owner, face, declaration: sources.get(authority) ?? null,
      orientation: body.faces[face]!.inverted === true
        ? authority.orientation === 1 ? -1 : 1
        : authority.orientation,
    };
  });
  return (raw: number): IAutoMovieGeometryRealization.IVertex | null => {
    if (
      !Number.isSafeInteger(raw) ||
      raw < 0 ||
      raw >= mesh.positions.length / 3
    )
      return null;
    const start: number = 3 * raw;
    const bound: Binding | null | undefined = owners[mesh.coordinates[start]!];
    if (!bound) return null;
    return {
      generation,
      raw,
      ...bound,
      chart: [mesh.coordinates[start + 1]!, mesh.coordinates[start + 2]!],
      position: [
        mesh.positions[start]!,
        mesh.positions[start + 1]!,
        mesh.positions[start + 2]!,
      ],
    };
  };
}
