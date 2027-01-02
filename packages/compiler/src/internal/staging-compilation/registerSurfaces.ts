import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedRig,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import {
  AutoMovieKinematicsSurfacePreparing,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { equalValues } from "../records/equalValues";
import type { borrowSurfaces } from "./borrowSurfaces";

/**
 * Keep the prepared solids of each canonical rig in the session, and let bodies ask for them.
 *
 * Pure followers can change the numbering of links without changing their solids.
 * Share the trees by the declarations they use and map their link ids on demand.
 */
export function registerSurfaces(
  records: IAutoMovieCompilerRecords,
  currentDebit?: () => IAutoMovieWorkObserver["debit"] | undefined,
): (
  context: Source,
) => AutoMovieKinematicsStepPlaying.IPasses["prepareSurfaces"] {
  let installed: {
    readonly mappedLines: (
      context: IAutoMovieCompilerQueryContext,
      rig: IAutoMovieResolvedRig,
    ) => { readonly value: readonly AutoMovieKinematicsSurfacePreparing.ILine[] };
    readonly canonicalGaps: (
      context: IAutoMovieCompilerQueryContext,
      rig: IAutoMovieResolvedRig,
    ) => { readonly value: AutoMovieKinematicsSurfacePreparing.IGaps };
  } | undefined;
  const install = () => {
    if (installed !== undefined) return installed;
    const canonicalLineList = records.record<
      IAutoMovieResolvedRig,
      readonly AutoMovieKinematicsSurfacePreparing.ILine[],
      AutoMovieStagingFindingKind,
      readonly AutoMovieKinematicsSurfacePreparing.ILine[]
    >({
      name: "stagingCompilation.canonicalLineList",
      // If the owner of the id table was evicted, the bare numbers still
      // have to refer to the rig from which the table will be reconstructed.
      key: (rig) => [solidLinks(rig), rig.links.map(({ id }) => id)],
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
      key: solidLinks,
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
      key: (rig) => rig,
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
      key: (rig) => [
        solidLinks(rig), rig.rig.sites,
        rig.sites.map(({ link }) => rig.rig.links[link]?.id),
      ],
      opaque: true,
      shareable: true,
      compute: (_context, rig) => ({
        success: true,
        value: AutoMovieKinematicsSurfacePreparing.gaps(rig),
      }),
    });
    installed = { mappedLines, canonicalGaps };
    return installed;
  };
  return (context) => (stage) => {
    const multiple = stage.bodies.length > 1;
    const lines = readers(context, multiple, (current, rig) => install().mappedLines(current, rig), currentDebit);
    const gaps = readers(context, multiple, (current, rig) => install().canonicalGaps(current, rig), currentDebit);
    return {
      ...stage,
      bodies: stage.bodies.map((body) => (hasAnySolid(body.rig)
        ? {
            ...body,
            lines: lines(body),
            gaps: gaps(body),
          }
        : {
            ...body,
            lines: NO_LINES,
            gaps: NO_GAPS,
          })),
    };
  };
}

const EMPTY_LINES: readonly AutoMovieKinematicsSurfacePreparing.ILine[] = Object.freeze([]);
const EMPTY_GAPS: AutoMovieKinematicsSurfacePreparing.IGaps = new Map();
const NO_LINES = (): readonly AutoMovieKinematicsSurfacePreparing.ILine[] => EMPTY_LINES;
const NO_GAPS = (): AutoMovieKinematicsSurfacePreparing.IGaps => EMPTY_GAPS;

/** Whether any link of a rig declares at least one solid. Never touches `rig.digest`. */
function hasAnySolid(rig: IAutoMovieResolvedRig): boolean {
  const { links } = rig.rig;
  for (let i: number = 0; i < links.length; ++i)
    if (links[i]!.solids.length !== 0) return true;
  return false;
}

type Source = IAutoMovieCompilerQueryContext | ReturnType<typeof borrowSurfaces>["read"];

/** Omitting a follower can only remove links without solids. */
function solidLinks(rig: IAutoMovieResolvedRig) {
  return rig.rig.links.filter(({ solids }) => solids.length !== 0);
}

/** Canonical prepared lines with link ids for O(links) remapping across staging `keep` masks. */
interface ICanonicalLines {
  readonly lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[];
  readonly linkIds: readonly string[];
}

/** Share the accessor, never a pose's loan. Even the key is read only on demand. */
function readers<Value extends object>(
  context: Source,
  multiple: boolean,
  load: (current: IAutoMovieCompilerQueryContext, rig: IAutoMovieResolvedRig) => { readonly value: Value },
  currentDebit?: () => IAutoMovieWorkObserver["debit"] | undefined,
): (body: { readonly rig: IAutoMovieResolvedRig }) => () => Value {
  let shared: Map<string, { rig: IAutoMovieResolvedRig; read: () => Value }> | undefined;
  return (body) => {
    if (!multiple) return askOnce(context, (current) => load(current, body.rig).value);
    let read: (() => Value) | undefined;
    return () => {
      if (read) return read();
      const rig = body.rig;
      const digest = rig.digest;
      const known = digest ? shared?.get(digest) : undefined;
      const next = known && equalValues(known.rig, rig, false, currentDebit?.())
        ? known.read
        : askOnce(context, (current) => load(current, rig).value);
      const result = next();
      if (!known && digest) {
        shared ??= new Map();
        shared.set(digest, { rig, read: next });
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
