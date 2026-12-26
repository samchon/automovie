import type {
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelFit,
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";

/**
 * Compute the canonical content key of an assembled model, reusing precomputed
 * per-form geometry/cell/solid digests whenever a piece's invariant objects
 * match its source form.
 *
 * Produces an identical key whether `form.digests` was precomputed by
 * `model.form` or computed inline on a direct `assembleModel` call.
 */
export function assemblyKey(
  input: {
    readonly model: IAutoMovieCompiledModel;
    readonly pieces: readonly IModelPiece[];
    readonly rig: { readonly root: NonNullable<IAutoMovieCompiledModel["entity"]>["root"] } | null;
    readonly joints: IAutoMovieModelProducts["joints"];
    readonly features: IAutoMovieModelProducts["features"];
    readonly solids: ReadonlyMap<string, readonly IAutoMoviePhysicalShape[]>;
    readonly moments: IModelRecord["moments"];
    readonly unweighed: IModelRecord["unweighed"];
    readonly lights: readonly IAutoMovieModel.ILight[];
    readonly outputs: readonly IAutoMovieModelOutput[];
    readonly fits: readonly IAutoMovieModelFit[];
    readonly mechanism: Readonly<Record<string, unknown>>;
    readonly contact: Readonly<Record<string, unknown>>;
  },
  digest: (value: unknown) => string,
): string {
  const {
    model,
    pieces,
    rig,
    joints,
    features,
    solids,
    moments,
    unweighed,
    lights,
    outputs,
    fits,
    mechanism,
    contact,
  } = input;
  const pieceById: Map<string, IModelPiece> = new Map();
  for (const piece of pieces) pieceById.set(piece.part.id, piece);

  // Parts that show one drawing hold one mesh, each in a geometry of its own.
  const drawn: Map<object, string> = new Map();
  const digestGeometry = (geometry: IAutoMovieModelPart["geometry"]): string => {
    const shown: object = geometry.type === "mesh" ? geometry.mesh : geometry;
    const known: string | undefined = drawn.get(shown);
    if (known !== undefined) return known;
    const key: string = digest(geometry);
    drawn.set(shown, key);
    return key;
  };

  const partKeys = model.parts.map((part: IAutoMovieModelPart) => {
    const piece: IModelPiece | undefined = pieceById.get(part.id);
    const geometry: string =
      piece !== undefined &&
      part.geometry === piece.form.geometry &&
      piece.form.digests !== undefined
        ? piece.form.digests.geometry
        : digestGeometry(part.geometry);
    const { geometry: _geometry, ...rest } = part;
    return { ...rest, geometry };
  });

  const cellKeys: Map<string, string> = new Map();
  for (const [id, cell] of model.cells) {
    const piece: IModelPiece | undefined = pieceById.get(id);
    const cached: string | undefined =
      piece !== undefined && piece.form.cell === cell
        ? piece.form.digests?.cell
        : undefined;
    if (cached !== undefined) {
      cellKeys.set(id, cached);
      continue;
    }
    const geometry: string =
      piece !== undefined &&
      cell.geometry === piece.form.geometry &&
      piece.form.digests !== undefined
        ? piece.form.digests.geometry
        : digestGeometry(cell.geometry);
    const hull: string =
      piece !== undefined &&
      cell.hull === piece.form.cell?.hull &&
      piece.form.digests?.hull !== undefined
        ? piece.form.digests.hull
        : digestHull(cell.hull, digest);
    cellKeys.set(
      id,
      digest({
        volume: cell.volume,
        centroid: cell.centroid,
        unit: cell.unit,
        inertiaRotation: cell.inertiaRotation,
        hull,
        geometry,
        ...(samePointList(cell.points, cell.hull.vertices)
          ? {}
          : { points: cell.points }),
      }),
    );
  }

  const solidKeys: Map<
    string,
    readonly {
      readonly id: string;
      readonly material: string;
      readonly transform: IAutoMoviePhysicalShape["transform"];
      readonly shape: string;
    }[]
  > = new Map();
  for (const [id, shapes] of solids) {
    const piece: IModelPiece | undefined = pieceById.get(id);
    solidKeys.set(
      id,
      shapes.map((shape: IAutoMoviePhysicalShape) => {
        const ownSolid: IAutoMoviePhysicalShape | undefined =
          shapes.length === 1 ? piece?.form.solid : undefined;
        const cached: string | undefined =
          ownSolid !== undefined &&
          piece?.form.digests?.solid !== undefined &&
          sameSolidShape(shape, ownSolid)
            ? piece.form.digests.solid
            : undefined;
        return {
          id: shape.id,
          material: shape.material,
          transform: shape.transform,
          shape: cached ?? digestSolid(shape, piece, digest),
        };
      }),
    );
  }

  const {
    id: _id,
    name: _name,
    entity: _entity,
    parts: _parts,
    cells: _cells,
    ...restContent
  } = model;

  return digest({
    content: { ...restContent, parts: partKeys, cells: cellKeys },
    rig,
    joints,
    features,
    solids: solidKeys,
    moments,
    unweighed,
    ...(lights.length && { lights }),
    ...(outputs.length && { outputs }),
    ...(fits.length && { fits }),
    ...mechanism,
    ...contact,
  });
}

function digestHull(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  digest: (value: unknown) => string,
): string {
  return digest({
    faces: hull.faces,
    vertices: hull.vertices,
    centre: hull.centre,
    radius: hull.radius,
    depth: hull.depth,
    buried: hull.buried,
    tolerance: hull.tolerance,
  });
}

function digestSolid(
  solid: IAutoMoviePhysicalShape,
  piece: IModelPiece | undefined,
  digest: (value: unknown) => string,
): string {
  if (solid.kind === "hull") {
    if (solid.hull !== undefined) {
      const cachedHullSource: IAutoMoviePhysicalHullFaces.IHull | undefined =
        piece?.form.cell?.hull ??
        (piece?.form.solid?.kind === "hull" ? piece.form.solid.hull : undefined);
      const ownHull: string =
        piece !== undefined &&
        solid.hull === cachedHullSource &&
        piece.form.digests?.hull !== undefined
          ? piece.form.digests.hull
          : digestHull(solid.hull, digest);
      return digest({
        kind: "hull",
        hull: ownHull,
        ...(samePointList(solid.points, solid.hull.vertices)
          ? {}
          : { points: solid.points }),
      });
    }
    return digest({ kind: "hull", points: solid.points });
  }
  const { id: _id, material: _material, transform: _transform, ...rest } = solid;
  return digest(rest);
}

function sameSolidShape(
  placed: IAutoMoviePhysicalShape,
  own: IAutoMoviePhysicalShape,
): boolean {
  if (placed.kind !== own.kind) return false;
  switch (placed.kind) {
    case "hull":
      return (
        placed.hull === (own as typeof placed).hull &&
        placed.points === (own as typeof placed).points
      );
    case "box": {
      const other = own as typeof placed;
      return (
        placed.halfExtents.x === other.halfExtents.x &&
        placed.halfExtents.y === other.halfExtents.y &&
        placed.halfExtents.z === other.halfExtents.z
      );
    }
    case "sphere":
      return placed.radius === (own as typeof placed).radius;
    case "capsule": {
      const other = own as typeof placed;
      return (
        placed.radius === other.radius &&
        placed.halfLength === other.halfLength
      );
    }
  }
}

function samePointList(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const p: IAutoMovieVector3 = a[i]!;
    const q: IAutoMovieVector3 = b[i]!;
    if (!Object.is(p.x, q.x) || !Object.is(p.y, q.y) || !Object.is(p.z, q.z))
      return false;
  }
  return true;
}
