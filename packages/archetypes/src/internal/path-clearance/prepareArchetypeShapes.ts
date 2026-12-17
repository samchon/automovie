import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { ArchetypeLocalShape } from "./ArchetypeLocalShape";
import type { ArchetypeShapesReader } from "./ArchetypeShapesReader";
import type { IArchetypeCylinderRim } from "./IArchetypeCylinderRim";
import type { IArchetypeRoundHull } from "./IArchetypeRoundHull";
import { readArchetypeLocalShape } from "./readArchetypeLocalShape";

/**
 * Prepare each fixed part's local solid in part order. A span or replacement
 * that supplies different geometry is read at its actual dimensions.
 */
export function prepareArchetypeShapes(
  parts: readonly IAutoMovieModelPart[],
  cells?: AutoMovieArchetypeConvexCell.Table,
  rims?: ReadonlyMap<string, IArchetypeCylinderRim>,
): ArchetypeShapesReader {
  const prepareSolid = (
    part: IAutoMovieModelPart,
    pool?: Map<string, IArchetypeRoundHull>,
  ): { id: string; geometry: IAutoMovieModelPart["geometry"]; read: PartReader } => ({
    id: part.id,
    geometry: part.geometry,
    read: preparePart(part, cells?.get(part.id), pool, rims?.get(part.id)),
  });
  // Rest entries belong to the model. A replacement belongs only to this pose.
  type Solid = ReturnType<typeof prepareSolid>;
  let rest: (Solid | undefined)[] | undefined;
  return (posed) => {
    let replacements: (Solid | undefined)[] | undefined;
    return () => {
      const prepared: (Solid | undefined)[] = (rest ??=
        new Array<Solid | undefined>(parts.length));
      const result: IAutoMoviePhysicalShape[] = [];
      let pool: Map<string, IArchetypeRoundHull> | undefined;
      for (let index: number = 0; index < posed.length; ++index) {
        const part: IAutoMovieModelPart = posed[index]!;
        let solid: Solid | undefined = replacements?.[index];
        if (
          solid !== undefined &&
          (solid.id !== part.id ||
          solid.geometry !== part.geometry)
        ) {
          replacements![index] = undefined;
          solid = undefined;
        }
        solid ??= prepared[index];
        if (
          solid === undefined ||
          solid.id !== part.id ||
          solid.geometry !== part.geometry
        ) {
          if (posed.length > 1) pool ??= new Map();
          solid = prepareSolid(part, pool);
          const base: IAutoMovieModelPart | undefined = parts[index];
          if (
            base !== undefined &&
            base.id === solid.id &&
            base.geometry === solid.geometry
          )
            prepared[index] = solid;
          else (replacements ??= [])[index] = solid;
        }
        const shape: IAutoMoviePhysicalShape | undefined = solid.read(part);
        if (shape !== undefined) result.push(shape);
      }
      if (replacements !== undefined && replacements.length > posed.length)
        replacements.length = posed.length;
      return result;
    };
  };
}

type PartReader = (
  part: IAutoMovieModelPart,
) => IAutoMoviePhysicalShape | undefined;

function preparePart(
  part: IAutoMovieModelPart,
  cell: AutoMovieArchetypeConvexCell.ICell | undefined,
  pool?: Map<string, IArchetypeRoundHull>,
  rim?: IArchetypeCylinderRim,
): PartReader {
  try {
    const local: ArchetypeLocalShape | undefined = readArchetypeLocalShape(
      part,
      cell,
      pool,
      rim,
    );
    if (local === undefined) return () => undefined;
    const { id, material, ...geometry } = local;
    return (posed) => {
      const shape: IAutoMoviePhysicalShape = {
        id,
        material,
        transform: placement(posed),
        ...geometry,
      };
      if (shape.kind === "hull")
        return { ...shape, points: shape.points.map((point) => ({ ...point })) };
      if (shape.kind === "box")
        return { ...shape, halfExtents: { ...shape.halfExtents } };
      return shape;
    };
  } catch (error) {
    // Shape refusals still occur when shapes are read, in the posed part order.
    return () => {
      throw error;
    };
  }
}

function placement(part: IAutoMovieModelPart): IAutoMovieRigidTransform {
  const frame: IAutoMovieModelPart["transform"] = part.transform;
  return {
    position: frame === null ? { x: 0, y: 0, z: 0 } : { ...frame.translation },
    rotation: frame === null
      ? { x: 0, y: 0, z: 0, w: 1 }
      : { ...frame.rotation },
  };
}
