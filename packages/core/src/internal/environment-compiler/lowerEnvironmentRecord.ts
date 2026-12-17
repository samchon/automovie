import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieSubjectContribution,
  IAutoMovieTransform,
} from "@automovie/interface";

import { lowerBuiltEnvironment } from "../built-lowering/lowerBuiltEnvironment";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentForm } from "./IEnvironmentForm";
import { BUILDING_ROOT } from "./buildings/BUILDING_ROOT";
import type { IBuildingPiece } from "./buildings/IBuildingPiece";

/**
 * Write what is built as one record in the world and lower it to what a scene
 * reads.
 *
 * @param name The prefix of every published id.
 * @param frame Its frame in the world.
 * @param pieces Everything visible, each after the piece that carries it.
 * @param record Its spaces and what parts and joins them. The space
 *   `BUILDING_ROOT` holds them all, and every surface is walkable.
 * @param report Takes the findings.
 */
export function lowerEnvironmentRecord(
  name: string,
  frame: IAutoMovieTransform,
  pieces: readonly IBuildingPiece[],
  record: Pick<
    IAutoMovieBuiltEnvironment,
    "spaces" | "boundaries" | "openings" | "connectors" | "surfaces"
  >,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentForm | null {
  const environment: IAutoMovieBuiltEnvironment = {
    ...record,
    id: name,
    version: 1,
    units: "meter",
    buildings: [
      { id: BUILDING_ROOT, element: BUILDING_ROOT, space: BUILDING_ROOT },
    ],
    models: pieces.map(({ id, look }) => ({ ...look, id: `${name}/${id}` })),
    modelReferences: [],
    elements: [
      {
        id: BUILDING_ROOT,
        kind: "building",
        parent: null,
        transform: frame,
        model: null,
        space: BUILDING_ROOT,
      },
      ...pieces.map(
        ({ id, kind, parent, space, transform }): IAutoMovieBuiltElement => ({
          id,
          kind,
          parent,
          space,
          transform,
          model: `${name}/${id}`,
        }),
      ),
    ],
    spaces: [
      { id: BUILDING_ROOT, kind: "building", parent: null, cells: [] },
      ...record.spaces,
    ],
    walkable: record.surfaces.map(({ surface }): string => surface.id),
  };
  const lowered: IAutoMovieResult<
    IAutoMovieSubjectContribution,
    IAutoMovieConstraintError,
    null
  > = lowerBuiltEnvironment(environment);
  if (!lowered.success) {
    for (const error of lowered.errors)
      report({
        kind: "site",
        axis: error.path,
        value: error.value,
        reason: error.reason,
        fix: error.fix,
      });
    return null;
  }
  return {
    ...lowered.value,
    props: pieces.flatMap(({ prop }, at) =>
      prop
        ? [
            {
              node: `${name}/${pieces[at]!.id}`,
              model: environment.models[at]!,
              articulation: null,
            },
          ]
        : [],
    ),
  };
}
