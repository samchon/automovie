import {
  AutoMovieCoreAffordanceValidation,
  AutoMovieCoreGeometry,
  AutoMovieCoreModelValidation,
} from "@automovie/core";
import { AutoMovieGeometryAffordanceArticulation } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieError,
  IAutoMovieMesh,
  IAutoMovieMeshPiece,
  IAutoMovieMeshTopology,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import { meshArchetypePart } from "./meshArchetypePart";

/**
 * Report what any finished model must not have: a weighed part whose surface is
 * open, a mass its parts do not sum to, a joint that cannot reach its own
 * limits, and a site without a usable frame or owner.
 *
 * @returns One line per finding; empty for a sound model.
 */
export function inspectArchetypeModel(model: AutoMovieArchetype): string[] {
  return [
    ...explain(AutoMovieCoreModelValidation.validateModel({ model })),
    ...inspectSurfaces(model),
    ...inspectMass(model),
    ...inspectJoints(model),
    ...inspectSites(model),
  ];
}

/**
 * Every part that weighs or collides bounds a volume.
 *
 * As `Trimesh.is_volume` of trimesh `b185452cfb` (`trimesh/base.py`) asks:
 * watertight, consistently wound and with an outward, positive volume. A
 * primitive is closed by its kind.
 */
function inspectSurfaces(model: AutoMovieArchetype): string[] {
  return model.parts
    .filter(
      (part: IAutoMovieModelPart): boolean =>
        part.geometry.type !== "primitive" &&
        (model.masses[part.id]! > 0 || model.convexCells.has(part.id)),
    )
    .flatMap((part: IAutoMovieModelPart): string[] => {
      const mesh: IAutoMovieMesh = meshArchetypePart(part);
      const topology: IAutoMovieMeshTopology =
        AutoMovieCoreGeometry.inspectMeshTopology(mesh);
      if (!topology.watertight)
        return [
          `"${part.id}" is not closed: ${topology.boundaryEdges} open and ${topology.nonManifoldEdges} crowded edges`,
        ];
      if (
        !AutoMovieCoreGeometry.measureMeshPieces(mesh).every(
          (piece: IAutoMovieMeshPiece): boolean => piece.consistentlyWound,
        )
      )
        return [`"${part.id}" turns some of its faces inside out`];
      return topology.volume > 0
        ? []
        : [`"${part.id}" bounds a volume of ${topology.volume} m³`];
    });
}

/** The parts weigh what the model weighs. */
function inspectMass(model: AutoMovieArchetype): string[] {
  const properties: IAutoMovieCompiledModel.IMassProperties | null =
    model.properties;
  if (properties === null) return [];
  const { mass, centerOfMass, inertia } = properties;
  if (
    ![mass, ...Object.values(centerOfMass), ...Object.values(inertia)].every(
      Number.isFinite,
    ) ||
    !(mass > 0)
  )
    return [`its mass of ${mass} kg has no finite centre and inertia`];
  let sum: number = 0;
  for (const part of Object.values(model.masses)) sum += part;
  return Math.abs(sum - mass) <= 1e-9 * mass
    ? []
    : [`its parts weigh ${sum} kg, not its ${mass} kg`];
}

/** Every driven joint reaches both of its limits. */
function inspectJoints(model: AutoMovieArchetype): string[] {
  const joints: IAutoMovieAffordance["kind"][] =
    AutoMovieGeometryAffordanceArticulation.kinds();
  return model.affordances
    .filter(
      ({ kind, follows }: IAutoMovieAffordance): boolean =>
        joints.includes(kind) && follows === undefined,
    )
    .flatMap((joint: IAutoMovieAffordance): string[] => {
      const { minimum, maximum } =
        AutoMovieCoreAffordanceValidation.affordanceTravelRange(joint);
      return [minimum, maximum].flatMap((limit: number | null): string[] =>
        limit === null || limit === 0
          ? []
          : explain(model.articulate({ [joint.id]: limit })).map(
              (reason: string): string => `"${joint.id}" at ${limit}: ${reason}`,
            ),
      );
    });
}

/** Both ends of every site's extent give a place. */
function inspectSites(model: AutoMovieArchetype): string[] {
  return model.affordances.flatMap(({ id }: IAutoMovieAffordance): string[] =>
    [0, 1].flatMap((share: number): string[] =>
      explain(model.siteResult(id, share, share)).map(
        (reason: string): string => `"${id}" at ${share}: ${reason}`,
      ),
    ),
  );
}

function explain(result: {
  success: boolean;
  errors?: readonly IAutoMovieError[];
}): string[] {
  return (result.errors ?? []).map(
    (error: IAutoMovieError): string => `${error.path}: ${error.reason}`,
  );
}
