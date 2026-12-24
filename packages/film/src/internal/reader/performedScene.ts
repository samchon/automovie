import type {
  IAutoMovieCompilerMotion, IAutoMovieCompilerRequest, IAutoMovieCompilerSelection, IAutoMovieFilmView,
  IAutoMovieMotionInterval, IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import type { frameInputs } from "../camera/frameInputs";
import { refuse } from "../diagnostics/refuse";
import type { ISceneReader } from "./ISceneReader";
import { candidates } from "./candidates";
import { eventFrames } from "./eventFrames";

/**
 * Prepare the performance of a scene as what moves in it.
 *
 * @param window Film seconds that the shot reads.
 * @param options `retain` keeps the whole performance beside its window.
 */
export function performedScene(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  { shot, performers }: IBinding,
  performance: IAutoMovieCompilerSelection<"performance">,
  inputs: ReturnType<typeof frameInputs>,
  window: IAutoMovieMotionInterval,
  { display, physical, retain }: { readonly display: boolean; readonly physical: boolean; readonly retain: boolean },
): IFilmResult<ISceneReader & { readonly original: IAutoMoviePerformanceReader; readonly reader: IAutoMoviePerformanceReader }> {
  const source: ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]> = request.motion.author.prepare(performance, {
    ...(retain ? {} : { interval: window }),
    // @todo `keypoints` of the performance reader serves the joints of a
    // skeleton. Once it serves every joint of a model, a body without a
    // skeleton gives pose hints here as well.
    frames: [...inputs.frames, ...eventFrames(shot.events)], display: display ? performers : [], keypoints: display ? performers : [],
    // Motion publishes no shape of a prop and refuses such a request.
    shapes: physical ? performers : [],
  });
  const prepared: ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]> = source.success && retain ?
    request.motion.author.prepare(source.value, { interval: window }) : source;
  if (!prepared.success) return { success: false, value: null, errors: prepared.errors.map((error) => ({
    ...refuse("film.window", "service", ["scene", "performance"], error.value,
      error.expected, error.reason, error.fix).errors[0]!,
    ...(error.location ? { location: error.location } : {}),
  })) };
  const reader: IAutoMoviePerformanceReader = prepared.value;
  return { success: true, value: { original: source.value!, reader, read: (second, side): ISceneReader.ISample | null => {
    const sample: ReturnType<typeof reader.read> = reader.read(side ? { filmSecond: second, side } : { filmSecond: second });
    if (!sample.success) return null;
    const { value } = sample;
    return {
      second: value.filmSecond, camera: side ? { ...value, side } : value,
      moved: value.performers.flatMap(({ placement, root }): ISceneReader.ISample["moved"][number][] =>
        placement ? [{ placement, root }] : []),
      view: (): IFilmResult<Pick<IAutoMovieFilmView, "performance">> => ({ success: true, value: { performance: value } }),
      sweep: ({ from, to, radius, obstacles, excluded }): ReturnType<ISceneReader.ISample["sweep"]> =>
        queries.push(request, { from, to, radius, shapes: candidates(obstacles, from, to, radius, value.shapes, excluded) }),
    };
  } } };
}
