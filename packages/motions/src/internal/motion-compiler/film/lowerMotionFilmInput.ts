import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { createHumanMotionAbort } from "../../human-refusal-diagnostics/createHumanMotionAbort";
import type { PrepareMovement } from "../movement/PrepareMovement";
import { prepareMovements } from "../movement/prepareMovements";
import type { IMotionFilmInput } from "./IMotionFilmInput";
import { bindFilmProp } from "./bindFilmProp";
import { placeCueTrack } from "./cues/placeCueTrack";
import { placeFilmPerformer } from "./placeFilmPerformer";
import { readFilmPerformerStart } from "./readFilmPerformerStart";

/**
 * Turn what a film declares into what its plan reads, once, before anything is
 * planned: the cue tracks into film seconds, and each staged prop into its
 * model's joints and its movement. A refused track keeps the rows before the
 * refused one, and every other track stays whole.
 *
 * @param input The authored film.
 * @returns The lowered input, with the refused rows named by their track and
 *   the refused movements by their prop.
 */
export function lowerMotionFilmInput(
  input: IAutoMovieMotionHumanPerformance.IInput,
): IAutoMovieResult<IMotionFilmInput, IAutoMovieMotionError> {
  const { cues: declared, props: staged, ...rest } = input;
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  const prepare: PrepareMovement = prepareMovements();
  const cast: string[] = input.performers.map(
    ({ subject }: IAutoMovieMotionHumanPerformance.IInput["performers"][number]): string => subject,
  );
  const props: IAutoMovieMotionHumanProp[] | undefined = staged?.map(
    (prop: IAutoMovieMotionHumanProp, index: number) => {
      const bound: ReturnType<typeof bindFilmProp> = bindFilmProp(
        prop,
        prepare,
        `props[${index}]`,
        cast,
      );
      if (!bound.success) errors.push(...bound.errors);
      warnings.push(...(bound.warnings ?? []));
      return bound.value;
    },
  );
  const cues: Record<string, readonly IAutoMovieScheduleCue[]> = {};
  const performers: IMotionFilmInput["performers"] = input.performers.map((performer, index) => {
    const placed = placeFilmPerformer(performer);
    if (!placed.success)
      throw createHumanMotionAbort({
        ...placed.errors[0]!,
        structural: true,
        performer: performer.subject,
        axis: `performers[${index}].station.${placed.errors[0]!.axis}`,
      });
    warnings.push(...(placed.warnings ?? []));
    return placed.value;
  });
  const start = readFilmPerformerStart(performers);
  for (const [name, track] of Object.entries(declared ?? {})) {
    const placed: ReturnType<typeof placeCueTrack> = placeCueTrack(track, start);
    cues[name] = placed.value ?? [];
    if (!placed.success)
      for (const finding of placed.errors)
        errors.push({ ...finding, axis: `cues.${name}.${finding.axis}` });
  }
  const value: IMotionFilmInput = {
    ...rest,
    performers,
    ...(props === undefined ? {} : { props }),
    ...(declared === undefined ? {} : { cues }),
  };
  const noted: { readonly warnings?: readonly IAutoMovieMotionError[] } =
    warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...noted }
    : { success: false, value, errors, ...noted };
}
