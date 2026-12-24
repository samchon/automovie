import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

export namespace ballStrikeCaseBall {
  /** A seeded draw or the authored dimensions of this particular ball. */
  export type Declaration = Pick<AutoMovieArchetypeSphericalBall.IParams, "location" | "grip"> &
    ({ seed: number; diameter?: number; mass?: number } |
     { seed?: never; diameter: number; mass: number });

  /** Placed ball prop with its collision sphere, radius, and world centre. */
  export interface IProp {
    prop: IAutoMovieMotionPerformance.IProp;
    shapes: readonly [IAutoMoviePhysicalShapeSphere];
    radius: number;
    centre: IAutoMovieVector3;
  }
}

/** Place the model's own collision sphere at the requested world centre. */
export function ballStrikeCaseBall(
  place: (radius: number) => IAutoMovieVector3,
  kind: AutoMovieArchetypeSphericalBall.Kind = "football",
  declaration?: ballStrikeCaseBall.Declaration,
): IAutoMovieResult<ballStrikeCaseBall.IProp, IAutoMovieError, ballStrikeCaseBall.IProp | null> {
  if (!declaration)
    throw new Error(`The ${kind} needs an authored grip and either a draw seed or both diameter and mass.`);
  const { seed, ...params } = declaration;
  const subject = AutoMovieArchetypeSphericalBall.create({ ...params, id: "ball", kind }, seed);
  const compiler = new AutoMovieCompiler();
  try {
    const reader = compiler.model.prepare(subject, { tables: ["solids"], sites: [] });
    const errors: IAutoMovieError[] = reader.success ? [] : [...reader.errors];
    if (reader.value === null) return { success: false, value: null, errors, warnings: reader.warnings ?? [] };
    const result = reader.value.read({ type: "solids", state: {} });
    const warnings = [...(reader.warnings ?? []), ...(result.warnings ?? [])];
    if (!result.success) errors.push(...result.errors);
    if (result.value === null) return { success: false, value: null, errors, warnings };
    const [shape] = result.value.solids;
    if (shape?.kind !== "sphere" || result.value.solids.length !== 1)
      throw new Error(`Expected one ${kind} sphere.`);
    const centre = place(shape.radius);
    const frame = AutoMovieGeometryRigidTransform.prepareParent(shape.transform)({
      position: centre, rotation: shape.transform.rotation,
    });
    const value: ballStrikeCaseBall.IProp = {
      radius: shape.radius, centre, shapes: [shape],
      prop: { id: "ball", location: declaration.location, subject, frame, points: {} },
    };
    return errors.length === 0 ? { success: true, warnings, value } : { success: false, errors, warnings, value };
  } finally {
    compiler.close();
  }
}
