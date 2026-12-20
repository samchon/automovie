import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

/** Compare detached neutral measurements and retain only the last successful result. */
export function prepareHumanMeasurementReader<T>(
  realize: (
    params: IAutoMovieHumanParameters,
  ) => IAutoMovieResult<T, IAutoMovieGeometryError, null>,
  copy: (value: T) => T,
): (
  params: IAutoMovieHumanParameters,
) => IAutoMovieResult<T, IAutoMovieGeometryError, null> {
  let previous: IAutoMovieHumanParameters | undefined;
  let accepted: T | undefined;
  let revision: number = 0;
  let published: number = 0;
  return (
    params: IAutoMovieHumanParameters,
  ): IAutoMovieResult<T, IAutoMovieGeometryError, null> => {
    const current: number = ++revision;
    const input: IAutoMovieHumanParameters = AutoMovieGeometryDependency.capture<IAutoMovieHumanParameters>(
      {
        body: params.body,
        head: params.head,
        ...(Object.hasOwn(params, "extremities") ? { extremities: params.extremities } : {}),
      },
      previous,
    );
    if (accepted !== undefined && input === previous)
      return { success: true, value: copy(accepted) };
    const result: IAutoMovieResult<T, IAutoMovieGeometryError, null> = realize(
      input,
    );
    if (!result.success || result.warnings !== undefined || current < published)
      return result;
    const value: T = copy(result.value);
    published = current;
    previous = input;
    accepted = result.value;
    return { success: true, value };
  };
}
