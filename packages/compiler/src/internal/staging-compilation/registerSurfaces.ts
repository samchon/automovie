import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedRig,
} from "@automovie/interface";
import {
  type AutoMovieKinematicsStepPlaying,
  AutoMovieKinematicsSurfacePreparing,
} from "@automovie/kinematics";

/**
 * Keep the prepared solids of each rig in the session, and let bodies ask for them.
 *
 * Their trees hang on the rig alone, so all stagings, bodies and solves share them. They are
 * prepared when a service first asks, because most stagings read few solids so. What a service gets
 * is asked of the session once for each run.
 */
export function registerSurfaces(
  records: IAutoMovieCompilerRecords,
): (context: IAutoMovieCompilerQueryContext) => AutoMovieKinematicsStepPlaying.IPasses["prepareSurfaces"] {
  const keep = <Value>(
    name: string,
    prepare: (rig: IAutoMovieResolvedRig) => Value,
  ): (context: IAutoMovieCompilerQueryContext, rig: IAutoMovieResolvedRig) => Value => {
    const run = records.record<IAutoMovieResolvedRig, Value, AutoMovieStagingFindingKind, Value>({
      name: `stagingCompilation.${name}`,
      // The trees of a solid are read by their own functions.
      opaque: true,
      compute: (_context, rig) => ({ success: true, value: prepare(rig) }),
    });
    return (context, rig) => run(context, rig).value;
  };
  const lines = keep("lines", AutoMovieKinematicsSurfacePreparing.lines);
  const gaps = keep("gaps", AutoMovieKinematicsSurfacePreparing.gaps);
  return (context) => (stage) => ({
    ...stage,
    bodies: stage.bodies.map((body) => ({
      ...body,
      lines: askOnce(() => lines(context, body.rig)),
      gaps: askOnce(() => gaps(context, body.rig)),
    })),
  });
}

function askOnce<Value>(ask: () => Value): () => Value {
  let answer: { readonly value: Value } | null = null;
  return () => (answer ??= { value: ask() }).value;
}
