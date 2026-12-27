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

/** Canonical prepared lines with link ids for O(links) remapping across staging `keep` masks. */
interface ICanonicalLines {
  readonly lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[];
  readonly linkIds: readonly string[];
}

/**
 * Keep the prepared solids of each canonical rig in the session, and let bodies ask for them.
 *
 * Their trees hang on the canonical declaration rig alone (`rig.whole?.digest ?? rig.digest`),
 * so all stagings, bodies, `keep` masks and shared sessions reuse the same BVH trees without
 * rebuilding per body or staging. They are prepared lazily when a service first asks.
 */
export function registerSurfaces(
  records: IAutoMovieCompilerRecords,
): (context: IAutoMovieCompilerQueryContext | (() => IAutoMovieCompilerQueryContext)) => AutoMovieKinematicsStepPlaying.IPasses["prepareSurfaces"] {
  const canonicalKey = (rig: IAutoMovieResolvedRig): unknown =>
    (rig.whole?.digest || rig.digest) || rig;
  const canonicalLines = records.record<
    IAutoMovieResolvedRig,
    ICanonicalLines,
    AutoMovieStagingFindingKind,
    ICanonicalLines
  >({
    name: "stagingCompilation.canonicalLines",
    key: canonicalKey,
    opaque: true,
    shareable: true,
    compute: (_context, rig) => {
      const lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[] =
        AutoMovieKinematicsSurfacePreparing.lines(rig);
      return {
        success: true,
        value: {
          lines,
          linkIds: lines.map(({ link }) => rig.links[link]!.id),
        },
      };
    },
  });
  const mappedLines = records.record<
    IAutoMovieResolvedRig,
    readonly AutoMovieKinematicsSurfacePreparing.ILine[],
    AutoMovieStagingFindingKind,
    readonly AutoMovieKinematicsSurfacePreparing.ILine[]
  >({
    name: "stagingCompilation.lines",
    key: (rig) => rig.digest || rig,
    opaque: true,
    shareable: true,
    compute: (context, rig) => {
      const base: ICanonicalLines = canonicalLines(context, rig).value;
      const sameOrder: boolean = base.lines.every(
        ({ link }, index) => rig.links[link]?.id === base.linkIds[index],
      );
      if (sameOrder) return { success: true, value: base.lines };
      const indexById: ReadonlyMap<string, number> = new Map(
        rig.links.map(({ id }, index) => [id, index]),
      );
      const remapped: AutoMovieKinematicsSurfacePreparing.ILine[] = [];
      for (let i: number = 0; i < base.lines.length; ++i) {
        const mapped: number | undefined = indexById.get(base.linkIds[i]!);
        if (mapped === undefined) continue;
        const entry: AutoMovieKinematicsSurfacePreparing.ILine = base.lines[i]!;
        remapped.push(mapped === entry.link ? entry : { ...entry, link: mapped });
      }
      return { success: true, value: remapped };
    },
  });
  const canonicalGaps = records.record<
    IAutoMovieResolvedRig,
    AutoMovieKinematicsSurfacePreparing.IGaps,
    AutoMovieStagingFindingKind,
    AutoMovieKinematicsSurfacePreparing.IGaps
  >({
    name: "stagingCompilation.gaps",
    key: canonicalKey,
    opaque: true,
    shareable: true,
    compute: (_context, rig) => ({
      success: true,
      value: AutoMovieKinematicsSurfacePreparing.gaps(rig),
    }),
  });
  return (context) => (stage) => ({
    ...stage,
    bodies: stage.bodies.map((body) => ({
      ...body,
      lines: askOnce(context, (current) => mappedLines(current, body.rig).value),
      gaps: askOnce(context, (current) => canonicalGaps(current, body.rig).value),
    })),
  });
}

/**
 * A prepared body can pass from one pose record to the next. Each record
 * must borrow the surfaces it uses, even when the solver keeps that body.
 */
function askOnce<Value extends object>(
  context: IAutoMovieCompilerQueryContext | (() => IAutoMovieCompilerQueryContext),
  ask: (current: IAutoMovieCompilerQueryContext) => Value,
): () => Value {
  if (typeof context !== "function") {
    let answer: Value | undefined;
    return () => {
      answer ??= ask(context);
      return answer;
    };
  }
  // A completed query and its frame must be releasable before the play ends.
  let answers: WeakMap<IAutoMovieCompilerQueryContext, Value> | undefined;
  return () => {
    const current = context();
    const known = answers?.get(current);
    if (known) return known;
    const value = ask(current);
    (answers ??= new WeakMap()).set(current, value);
    return value;
  };
}
