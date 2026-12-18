import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelCavity,
  IAutoMovieCompiledModelPose,
  IAutoMovieCompiledModelReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/collision/AutoMovieCorePhysicsGjkTypes";
import { preparePhysicalShapeBounds } from "../../physical-bounds/preparePhysicalShapeBounds";
import { physicalShapeGjkCast } from "../../physical-shape/gjk/physicalShapeGjkCast";
import { preparePhysicalShapeGjkAdmitted } from "../../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import { preparePhysicalShapeGjkSolid } from "../../physical-shape/gjk/preparePhysicalShapeGjkSolid";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { identity } from "../../rotation/quaternion/identity";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { add } from "../../vectors/vector3/add";
import { createModelError } from "../createModelError";

/** How far a thing that only touches a side may read past it, metres. */
const TOUCH: number = 1e-9;

/** Failed findings without a value. */
type Failure = IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError>;

/**
 * Prepare a cavity of a compiled model to judge what goes in and out.
 *
 * Nothing of the model's surface is read: the room comes from the cavity's own
 * width, depth and height, and the way out from the solids its gate carries.
 *
 * @param model The compiled model.
 * @param reader Its reader.
 * @param id The cavity's id.
 */
export function prepareModelCavity(
  model: IAutoMovieCompiledModel,
  reader: IAutoMovieCompiledModelReader,
  id: string,
): IAutoMovieResult<
  IAutoMovieCompiledModelCavity,
  IAutoMovieArchetypeError,
  null
> {
  const refuse = (
    ...inputs: Omit<
      Parameters<typeof createModelError>[0],
      "kind" | "archetype"
    >[]
  ): Failure => ({
    success: false,
    value: null,
    errors: inputs.map((input) =>
      createModelError({
        kind: "parameter",
        archetype: model.archetype,
        ...input,
      }),
    ),
  });
  const cavity: IAutoMovieAffordance | undefined = model.affordances.find(
    (contact: IAutoMovieAffordance): boolean =>
      contact.id === id && contact.kind === "cavity",
  );
  if (cavity === undefined)
    return refuse({
      axis: "cavity",
      value: id,
      feasible: {
        kind: "alternatives",
        values: model.affordances
          .filter(({ kind }: IAutoMovieAffordance): boolean => kind === "cavity")
          .map((contact: IAutoMovieAffordance): string => contact.id),
      },
      reason: `the model has no cavity "${id}"`,
      fix: "name one of its cavities",
    });
  const { gate, retention }: IAutoMovieAffordance = cavity;
  const width: number = cavity.width!;
  const depth: number = cavity.depth!;
  const height: number = cavity.height!;

  // The gate and what rides it close the cavity together.
  const riding: Set<string> = new Set(gate === undefined ? [] : [gate]);
  for (const carrier of riding)
    for (const contact of model.affordances)
      if (contact.rides === carrier) riding.add(contact.id);
  const leaves: Set<string> = new Set(
    model.affordances
      .filter((contact: IAutoMovieAffordance): boolean => riding.has(contact.id))
      .flatMap(
        (contact: IAutoMovieAffordance): readonly string[] =>
          contact.parts ?? [],
      ),
  );

  return {
    success: true,
    value: {
      admit: ({
        id: load,
        pose,
        shapes,
      }: IAutoMovieCompiledModelCavity.ILoad): IAutoMovieResult<
        IAutoMovieCompiledModelCavity.IRoom,
        IAutoMovieArchetypeError,
        null
      > => {
        const { min, max }: IAutoMoviePhysicalShapeBounds.IResult = surround(
          shapes,
          pose,
        );
        const room: IAutoMovieCompiledModelCavity.IRoom = {
          width: width / 2 - Math.max(max.x, -min.x),
          depth: depth / 2 - Math.max(max.z, -min.z),
          height: height - max.y,
        };
        const faults: Parameters<typeof refuse> = [];
        const exceed = (
          axis: keyof IAutoMovieCompiledModelCavity.IRoom,
          size: number,
          limit: number,
        ): void => {
          if (room[axis] >= -TOUCH) return;
          faults.push({
            axis,
            value: size,
            feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
            reason:
              size > limit + TOUCH
                ? `"${load}" is ${size} m in ${axis} and "${id}" holds ${limit} m`
                : `"${load}" stands ${-room[axis]} m past a side of "${id}" in ${axis}`,
            fix:
              size > limit + TOUCH
                ? "choose a smaller load or a larger cavity, or turn the load"
                : "move the load toward the cavity's middle",
          });
        };
        exceed("width", max.x - min.x, width);
        exceed("depth", max.z - min.z, depth);
        if (retention === "lid-closed") exceed("height", max.y - min.y, height);
        if (min.y < -TOUCH)
          faults.push({
            axis: "floor",
            value: min.y,
            reason: `"${load}" sinks ${-min.y} m under the floor of "${id}"`,
            fix: "raise the load onto the cavity's floor",
          });
        return faults.length === 0
          ? { success: true, value: room }
          : refuse(...faults);
      },

      transfer: (
        { id: load, pose, shapes }: IAutoMovieCompiledModelCavity.ILoad,
        way: IAutoMovieVector3,
        state: Readonly<Partial<Record<string, number>>>,
      ): IAutoMovieResult<null, IAutoMovieArchetypeError, null> => {
        if (leaves.size === 0) return { success: true, value: null };
        const posed: IAutoMovieResult<
          IAutoMovieCompiledModelPose<string>,
          IAutoMovieArchetypeError,
          null
        > = reader.pose(state);
        if (!posed.success) return posed;
        const { translation: position, rotation }: IAutoMovieAffordance["frame"] =
          posed.value.affordances.find(
            (contact: IAutoMovieAffordance): boolean => contact.id === id,
          )!.frame;
        const start: IAutoMovieRigidTransform = prepareCompose({
          position,
          rotation,
        })(pose);
        const end: IAutoMovieRigidTransform = {
          position: add(start.position, rotateVector(rotation, way)),
          rotation: start.rotation,
        };
        const { admit, query }: AutoMovieCorePhysicsGjkTypes.IAdmittedQueries =
          preparePhysicalShapeGjkAdmitted();
        // A solid carried straight sweeps the hull of its two ends.
        const swept: (AutoMovieCorePhysicsGjkTypes.IAdmittedSolid | undefined)[] =
          shapes.map((shape: IAutoMoviePhysicalShape) => {
            const solid: ReturnType<typeof preparePhysicalShapeGjkSolid> =
              preparePhysicalShapeGjkSolid(shape);
            return admit(physicalShapeGjkCast(solid(start), solid(end), 0));
          });
        for (const leaf of posed.value.shapes()) {
          if (!leaves.has(leaf.id)) continue;
          const solid: AutoMovieCorePhysicsGjkTypes.IAdmittedSolid | undefined =
            admit(
              preparePhysicalShapeGjkSolid(leaf)({
                position: { x: 0, y: 0, z: 0 },
                rotation: identity(),
              }),
            );
          if (swept.some((body): boolean => query(body, solid).lower <= 0))
            return refuse({
              axis: gate!,
              value: posed.value.travels.get(gate!) ?? 0,
              reason: `"${leaf.id}" stands in the way of "${load}" out of "${id}"`,
              fix: `open "${gate}" first`,
            });
        }
        return { success: true, value: null };
      },
    },
  };
}

/** The box round solids at a pose, along the axes of the pose's frame. */
function surround(
  shapes: readonly IAutoMoviePhysicalShape[],
  pose: IAutoMovieRigidTransform,
): IAutoMoviePhysicalShapeBounds.IResult {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const shape of shapes) {
    const box: IAutoMoviePhysicalShapeBounds.IResult =
      preparePhysicalShapeBounds(shape)(pose);
    for (const key of ["x", "y", "z"] as const) {
      min[key] = Math.min(min[key], box.min[key]);
      max[key] = Math.max(max[key], box.max[key]);
    }
  }
  return { min, max };
}
