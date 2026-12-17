import type {
  IAutoMovieArchetypeError,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMoved,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import type { PrepareMovement } from "../movement/PrepareMovement";
import { readFilmPropModel } from "./readFilmPropModel";

/**
 * Bind a staged prop to its model's joints and to its declared movement, once
 * for the whole film.
 *
 * The model is posed at the travels its movement gives, with the travels of the
 * performance's drives and tracks set over them. A reader the prop states for
 * itself stays.
 *
 * @param prop The staged prop.
 * @param prepare The film's movement service.
 * @param path The prop's address, for the findings.
 * @returns The bound prop, with the movement's findings and whatever of it
 *   still plays.
 */
export function bindFilmProp(
  prop: IAutoMovieMotionHumanProp,
  prepare: PrepareMovement,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanProp, IAutoMovieMotionError> {
  const { model, movement }: IAutoMovieMotionHumanProp = prop;
  const posed: ((
    state: Readonly<Record<string, number>>,
  ) => IAutoMovieMotionHumanProp.ArticulationResult) | undefined =
    model?.articulate === undefined
      ? undefined
      : (
          state: Readonly<Record<string, number>>,
        ): IAutoMovieMotionHumanProp.ArticulationResult => {
          const result:
            | IAutoMovieMotionHumanObject.IModel
            | IAutoMovieResult<
                IAutoMovieMotionHumanObject.IModel,
                IAutoMovieArchetypeError
              > = model.articulate!(state);
          return "success" in result
            ? { ...result, value: readFilmPropModel(result.value) }
            : { success: true, value: readFilmPropModel(result) };
        };
  const site: IAutoMovieMotionHumanProp["articulateSite"] =
    model?.prepareArticulateSite?.();
  const jointed: IAutoMovieMotionHumanProp = {
    ...prop,
    ...(prop.articulate !== undefined
      ? {}
      : posed === undefined
        ? prop.articulateSite === undefined && site !== undefined
          ? { articulateSite: site }
          : {}
        : {
            articulate: Object.assign(
              posed,
              site === undefined ? {} : { site },
            ),
          }),
  };
  if (movement === undefined) return { success: true, value: jointed };

  const moved: MovementResult<IAutoMovieMotionMoved> = prepare(
    movement,
    `${path}.movement`,
  );
  const errors: IAutoMovieMotionError[] = moved.success
    ? []
    : moved.errors.map(locate);
  const warnings: IAutoMovieMotionError[] = (moved.warnings ?? []).map(locate);
  const bodies: readonly IAutoMovieMotionMoved.IBody[] = (
    moved.value?.bodies ?? []
  ).filter(
    ({ piece }: IAutoMovieMotionMoved.IBody): boolean => piece === undefined,
  );
  const body: IAutoMovieMotionMoved.IBody | undefined =
    bodies.find(
      ({ entity }: IAutoMovieMotionMoved.IBody): boolean =>
        entity?.id === prop.subject,
    ) ?? (bodies.length === 1 ? bodies[0] : undefined);
  if (body === undefined && moved.success)
    errors.push(
      ...refuseHumanMotion({
        kind: "participant",
        axis: `${path}.movement`,
        value: prop.subject,
        feasible: {
          kind: "alternatives",
          values: bodies.flatMap(
            ({ entity }: IAutoMovieMotionMoved.IBody): string[] =>
              entity === undefined ? [] : [entity.id],
          ),
        },
        reason: `the movement moves ${bodies.length} bodies and none is ${prop.subject}`,
        fix: "give the prop the subject of the body it shows",
      }, 0, prop.frame.position).errors,
    );
  const value: IAutoMovieMotionHumanProp =
    body === undefined
      ? jointed
      : {
          ...jointed,
          motion: (t: number): IAutoMovieRigidTransform => body.root(t),
          ...(posed === undefined
            ? {}
            : {
                poseAt: (
                  t: number,
                  state: Readonly<Record<string, number>>,
                ): IAutoMovieMotionHumanProp.IPosed =>
                  posed({ ...body.pose(t).travels, ...state }).value,
              }),
        };
  const noted: { readonly warnings?: readonly IAutoMovieMotionError[] } =
    warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...noted }
    : { success: false, value, errors, ...noted };

  /** A movement's finding as the film publishes it. */
  function locate(finding: MovementError): IAutoMovieMotionError {
    return finding.domain === "motion"
      ? finding
      : toHumanMotionError(
          {
            kind: "parameter",
            axis: finding.path,
            value: finding.value,
            feasible: finding.feasible,
            reason: finding.reason,
            fix: finding.fix,
            source: finding,
          },
          finding.location?.filmTime ?? 0,
          finding.location?.point ?? prop.frame.position,
          finding.severity,
        );
  }
}
