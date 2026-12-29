import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedRig,
} from "@automovie/interface";
import {
  AutoMovieKinematicsSurfacePreparing,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { borrowSurfaces } from "./borrowSurfaces";

/**
 * Keep the prepared solids of each canonical rig in the session, and let bodies ask for them.
 *
 * Their trees hang on the canonical declaration rig alone (`rig.whole?.digest ?? rig.digest`),
 * so all stagings, bodies, `keep` masks and shared sessions reuse the same BVH trees without
 * rebuilding per body or staging. They are prepared lazily when a service first asks.
 */
export function registerSurfaces(
  records: IAutoMovieCompilerRecords,
): (
  context: Source,
) => AutoMovieKinematicsStepPlaying.IPasses["prepareSurfaces"] {
  const canonicalKey = (rig: IAutoMovieResolvedRig): unknown =>
    (rig.whole?.digest || rig.digest) || rig;
  const mappedKey = (rig: IAutoMovieResolvedRig): unknown => rig.digest || rig;
  const canonicalLineList = records.record<
    IAutoMovieResolvedRig,
    readonly AutoMovieKinematicsSurfacePreparing.ILine[],
    AutoMovieStagingFindingKind,
    readonly AutoMovieKinematicsSurfacePreparing.ILine[]
  >({
    name: "stagingCompilation.canonicalLineList",
    key: canonicalKey,
    opaque: true,
    shareable: true,
    compute: (_context, rig) => ({
      success: true,
      value: AutoMovieKinematicsSurfacePreparing.lines(rig),
    }),
  });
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
    compute: (context, rig) => {
      const lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[] =
        canonicalLineList(context, rig).value;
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
    key: mappedKey,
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
        remapped.push(
          mapped === entry.link ? entry : { ...entry, link: mapped },
        );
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
  return (context) => (stage) => {
    const multiple = stage.bodies.length > 1;
    const lines = readers(context, multiple, mappedKey, mappedLines);
    const gaps = readers(context, multiple, canonicalKey, canonicalGaps);
    return {
      ...stage,
      bodies: stage.bodies.map((body) => ({
        ...body,
        lines: lines(body),
        gaps: gaps(body),
      })),
    };
  };
}

type Source = IAutoMovieCompilerQueryContext | ReturnType<typeof borrowSurfaces>["read"];

/** Canonical prepared lines with link ids for O(links) remapping across staging `keep` masks. */
interface ICanonicalLines {
  readonly lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[];
  readonly linkIds: readonly string[];
}

/** Share the accessor, never a pose's loan. Even the key is read only on demand. */
function readers<Value extends object>(
  context: Source,
  multiple: boolean,
  key: (rig: IAutoMovieResolvedRig) => unknown,
  load: (current: IAutoMovieCompilerQueryContext, rig: IAutoMovieResolvedRig) => { readonly value: Value },
): (body: { readonly rig: IAutoMovieResolvedRig }) => () => Value {
  let shared: Map<string, () => Value> | undefined;
  return (body) => {
    if (!multiple) return askOnce(context, (current) => load(current, body.rig).value);
    let read: (() => Value) | undefined;
    return () => {
      if (read) return read();
      const rig = body.rig;
      const digest = key(rig);
      const known = typeof digest === "string" ? shared?.get(digest) : undefined;
      const next = known ?? askOnce(context, (current) => load(current, rig).value);
      const result = next();
      if (!known && typeof digest === "string") {
        shared ??= new Map();
        shared.set(digest, next);
      }
      read = next;
      return result;
    };
  };
}

/**
 * A prepared body can pass from one pose record to the next. Each record
 * must borrow the surfaces it uses, even when the solver keeps that body.
 */
function askOnce<Value extends object>(
  context: Source,
  ask: (current: IAutoMovieCompilerQueryContext) => Value,
): () => Value {
  if (typeof context === "function") return () => context(ask);
  let answer: Value | undefined;
  return () => {
    answer ??= ask(context);
    return answer;
  };
}
