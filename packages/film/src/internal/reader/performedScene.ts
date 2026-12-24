import type {
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import type { frameInputs } from "../camera/frameInputs";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import type { ISceneReader } from "./ISceneReader";
import { candidates } from "./candidates";
import { eventFrames } from "./eventFrames";

/**
 * Prepare the performance of a scene as what moves in it.
 *
 * A performance that does not have the features asked of it is played without them.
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
): IFilmResult<IPerformedScene, IPerformedScene | null> {
  type IPrepared = ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]>;
  const found: IFindings = { errors: [], warnings: [] };
  const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [
    ...inputs.frames,
    ...eventFrames(shot.events),
  ];
  function ask(features: boolean): IPrepared {
    return request.motion.author.prepare(performance, {
      ...(retain ? {} : { interval: window }),
      // @todo `keypoints` of the performance reader serves the joints of a
      // skeleton. Once it serves every joint of a model, a body without a
      // skeleton gives pose hints here as well.
      frames: features ? frames : [], display: display ? performers : [], keypoints: features && display ? performers : [],
      // Motion publishes no shape of a prop and refuses such a request.
      shapes: physical ? performers : [],
    });
  }
  function take(
    result: IPrepared,
    instead: string,
  ): IAutoMoviePerformanceReader | null {
    for (
      const [list, findings] of
      [[found.errors, result.success ? [] : result.errors], [found.warnings, result.warnings ?? []]] as const
    )
      for (const { value, expected, reason, fix, location } of findings) list.push({
        ...filmFinding("film.window", "service", ["scene", "performance"], value, expected, `${reason}${instead}`, fix),
        severity: list === found.errors ? "error" : "warning", ...(location ? { location } : {}),
      });
    return result.value;
  }
  const first: IPrepared = ask(true);
  const plain: IPrepared | null = !first.success && (frames.length || display)
    ? ask(false)
    : null;
  let source: IAutoMoviePerformanceReader | null = take(
    first,
    plain?.success
      ? " The performance is played without the features that the shot names."
      : "",
  );
  if (plain?.success) source = plain.value;
  const reader: IAutoMoviePerformanceReader | null =
    source && retain
      ? take(request.motion.author.prepare(source, { interval: window }), "")
      : source;
  if (!source || !reader) return conclude<IPerformedScene | null>(null, found);
  return conclude<IPerformedScene | null>(
    {
      original: source,
      reader,
      read: (second, side): ISceneReader.ISample | null => {
        const sample: ReturnType<typeof reader.read> = reader.read(
          side ? { filmSecond: second, side } : { filmSecond: second },
        );
        if (!sample.success) return null;
        const { value } = sample;
        return {
          second: value.filmSecond,
          camera: side ? { ...value, side } : value,
          moved: value.performers.flatMap(
            ({ placement, root }): ISceneReader.ISample["moved"][number][] =>
              placement ? [{ placement, root }] : [],
          ),
          view: (): ReturnType<ISceneReader.ISample["view"]> => ({
            performance: value,
          }),
          sweep: (
            { from, to, radius, obstacles, excluded },
          ): ReturnType<ISceneReader.ISample["sweep"]> =>
            queries.push(request, {
              from,
              to,
              radius,
              shapes: candidates(
                obstacles,
                from,
                to,
                radius,
                value.shapes,
                excluded,
              ),
            }),
        };
      },
    },
    found,
  );
}

/** What moves in the scene of a performance, with the performance itself. */
interface IPerformedScene extends ISceneReader {
  readonly original: IAutoMoviePerformanceReader;
  readonly reader: IAutoMoviePerformanceReader;
}
