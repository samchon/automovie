import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieFilmSequenceKey,
  IAutoMovieResult,
  IAutoMovieSequence,
} from "@automovie/interface";

import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { gather } from "../diagnostics/gather";
import { refuse } from "../diagnostics/refuse";
import type { IEdit } from "../edit-clock/IEdit";
import type { ISourceRange } from "../edit-clock/ISourceRange";
import { layoutEdit } from "../edit-clock/layoutEdit";
import type { IBindCache } from "./IBindCache";
import type { IBinding } from "./IBinding";
import type { IBoundEdit } from "./IBoundEdit";
import type { IFilmResult } from "./IFilmResult";
import { bindShot } from "./bindShot";
import { compileScenes } from "./compileScenes";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";
import { readShot } from "./readShot";
import { traceRequest } from "./traceRequest";

/**
 * Bind every shot of a sequence and lay the sequence on the clock of the film.
 *
 * A play and a clip whose shot has nothing to draw are left out with their
 * findings. Null remains where the sequence does not exist or has no length.
 */
export function bindEdit(
  request: IAutoMovieCompilerRequest,
  input: string | IAutoMovieFilmSequenceKey | IAutoMovieSequence,
  options?: {
    readonly mode?: "full" | "clock" | "events";
    readonly entryId?: string;
  },
): IFilmResult<IBoundEdit, IBoundEdit | null> {
  const defaultMode = options?.mode ?? "full";
  const targetEntryId: string | undefined = options?.entryId;
  const track = defaultMode === "full" && targetEntryId === undefined;
  const selection: IAutoMovieCompilerSelection<"sequence"> = typeof input === "string"
    ? { target: "sequence", id: input }
    : input.type === "sequence"
      ? { target: "sequence", id: input.id }
      : { target: "sequence", id: input.sequenceId, scope: input.scope ?? [] };
  const selected: {
    readonly shot: IAutoMovieCompilerSelection<"shot">;
    readonly mode: "full" | "clock" | "events";
    readonly lookup?: IAutoMovieCompilerDependency;
  }[] = [];
  const tracedProjection = traceRequest(request, () =>
    request.run<IBoundEdit["sequence"] | null, AutoMovieFilmFindingKind>({ selection }, (
      context: IAutoMovieCompilerQueryContext,
    ) => {
      const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieSequence> | undefined =
        context.member("sequence", selection.id, selection.scope);
      if (!member) return { success: false, value: null, errors: [{
        domain: "compiler", kind: "edit", producer: "film.edit", severity: "error",
        path: "", value: selection.id, segments: ["sequence"], sources: [], iterations: [],
        expected: "A sequence declared in this scope", reason: "The selected edit is absent.",
        fix: "Choose an available sequence or supply the missing declaration.",
        feasible: { kind: "alternatives", values: context.index("sequence", selection.scope).map((
          item,
        ) => item.id) },
      }] };
      const rawEntries: IBoundEdit["sequence"]["entries"] = member.field("entries")!.value;
      const scope: readonly IAutoMovieCompilerOwner[] = eachOwner(selection);
      let entries: IBoundEdit["sequence"]["entries"] = rawEntries;
      let layers: IBoundEdit["sequence"]["layers"];
      if (targetEntryId !== undefined) {
        const entryPos: number = rawEntries.findIndex(
          (entry): boolean => entry.id === targetEntryId,
        );
        if (entryPos >= 0) {
          let lastNeeded: number = entryPos;
          while (lastNeeded + 1 < rawEntries.length) {
            const currentEntry = rawEntries[lastNeeded]!;
            if (currentEntry.type !== "play" || !currentEntry.transition) break;
            ++lastNeeded;
          }
          entries = rawEntries.slice(0, lastNeeded + 1);
          for (let i: number = 0; i < entries.length; ++i) {
            const entry = entries[i]!;
            if (entry.type === "play")
              selected.push({
                shot: findScope(context, "shot", entry.shot, [
                  ...scope,
                  { type: "play", id: entry.id },
                ]),
                mode: i === entryPos ? "full" : "clock",
              });
          }
        } else {
          const rawLayers: IBoundEdit["sequence"]["layers"] = member.field("layers")?.value;
          // Earlier declarations own their ids, and an earlier clip may move
          // the opening of the next one. Keep their original clock positions.
          for (const [i, layer] of (rawLayers ?? []).entries()) {
            const index: number = layer.clips.findIndex(
              (item): boolean => item.id === targetEntryId,
            );
            if (index >= 0) {
              layers = [
                ...rawLayers!.slice(0, i),
                { ...layer, clips: layer.clips.slice(0, index + 1) },
              ];
              break;
            }
          }
          for (const entry of entries)
            if (entry.type === "play")
              selected.push({
                shot: findScope(context, "shot", entry.shot, [
                  ...scope,
                  { type: "play", id: entry.id },
                ]),
                mode: "clock",
              });
          for (const layer of layers ?? [])
            for (const clip of layer.clips)
              selected.push({
                shot: findScope(context, "shot", clip.shot, scope),
                mode: clip.id === targetEntryId ? "full" : "clock",
              });
        }
      } else {
        function select(
          use: Parameters<typeof findScope<"shot">>[2],
          owners: readonly IAutoMovieCompilerOwner[],
        ): void {
          const resolve = () => findScope(context, "shot", use, owners);
          // A nearer declaration may have been absent. Keep those reads
          // with this occurrence even when the resolved shot is shared.
          if (track && use.type === "reference" && !use.scope) {
            const { value, dependency } = traceRequest(request, resolve);
            selected.push({ shot: value, mode: defaultMode, lookup: dependency });
          } else selected.push({ shot: resolve(), mode: defaultMode });
        }
        for (const entry of entries)
          if (entry.type === "play")
            select(entry.shot, [...scope, { type: "play", id: entry.id }]);
        layers = member.field("layers")?.value;
        for (const layer of layers ?? [])
          for (const clip of layer.clips)
            select(clip.shot, scope);
      }
      const profile: IBoundEdit["sequence"]["propagationProfile"] = member.field("propagationProfile")?.value;
      // Only a picture shows a font, so the clock alone does not depend on the records.
      const ledger: IBoundEdit["sequence"]["ledger"] =
        defaultMode === "full" ? member.field("ledger")?.value : undefined;
      return { success: true, value: { type: "sequence", id: selection.id, name: member.field("name")!.value,
        ...(profile ? { propagationProfile: profile } : {}),
        ...(ledger ? { ledger } : {}),
        rate: member.field("rate")!.value, entries, ...(layers ? { layers } : {}) } };
    }),
  );
  const projection: IFilmResult<IBoundEdit["sequence"] | null> =
    tracedProjection.value;
  const sequenceDependency: IAutoMovieCompilerDependency =
    tracedProjection.dependency;
  const found: IFindings = { errors: [], warnings: [] };
  const sequence: IBoundEdit["sequence"] | null = gather(found, projection);
  if (!sequence) {
    if (!found.errors.length)
      return refuse("film.edit", "edit", ["sequence"], selection.id,
        "An existing sequence", "The selected edit is absent.", "Choose a sequence in this scope.");
    return conclude<IBoundEdit | null>(null, found);
  }
  const bindings: Map<string, IBinding> = new Map();
  const ranges: Map<string, ISourceRange | null> = new Map();
  const failures: Map<number, IAutoMovieResult.IFailure<null, IFilmFinding>> = new Map();
  const shared = new Map<object, IAutoMovieCompilerDependency>();
  function capture<T extends object>(read: () => T, owner?: (value: T) => object): T {
    const { value, dependency } = traceRequest(request, read);
    shared.set(owner ? owner(value) : value, dependency);
    return value;
  }
  const cache: IBindCache = {
    ...(track && { capture }),
    shots: new Map(),
    stagings: new Map(),
    sceneSteps: new Map(),
    acyclicChains: new Map(),
  };
  const reads: readonly ReturnType<typeof readShot>[] = selected.map(
    ({ shot, mode }) => readShot(request, shot, mode, cache),
  );
  const scenes: ReturnType<typeof compileScenes> = compileScenes(
    request,
    reads.map(({ value }) => value),
    selected.map(({ mode }) => mode === "events" ? "clock" : mode),
  );
  const reports = new Map<number, IAutoMovieCompilerDependency>();
  const bounds: readonly ReturnType<typeof bindShot>[] = reads.map((read, i) =>
    bindShot(read, scenes[i]!, ({ dependency }) => reports.set(i, dependency)),
  );
  type IScene = NonNullable<(typeof scenes)[number]>;
  const prefixes = new Map<IScene, IAutoMovieCompilerDependency>();
  function combine(
    owner: unknown,
    rows: readonly (IAutoMovieCompilerDependency | undefined)[],
  ): IAutoMovieCompilerDependency {
    const digests: string[] = [];
    for (const row of rows) {
      const digest = row?.complete ? row.digest : null;
      if (digest === null) return { complete: false, digest: null };
      digests.push(digest);
    }
    return { complete: true, digest: AutoMovieGeometryPlainContentOperations.digestPlainContent([owner, digests]) };
  }
  // Seal each ordered prefix once. The report belongs to the handoff that
  // opened it, so a sibling continuing at another instant stays independent.
  function prefix(scene: IScene, chain?: IBinding.IEarlierNode): IAutoMovieCompilerDependency {
    const pending: { scene: IScene; key: string | undefined }[] = [];
    for (let node: IScene | null = scene; node && !prefixes.has(node); node = node.earlier) {
      pending.push({ scene: node, key: chain?.key });
      chain = chain?.earlier ?? undefined;
    }
    while (pending.length) {
      const { scene: node, key } = pending.pop()!;
      const prior = node.earlier && prefixes.get(node.earlier)!;
      const step = key === undefined ? undefined : cache.sceneSteps.get(key);
      const edge = step && shared.get(step);
      prefixes.set(node, combine(
        ["continuation", key, node.staging, node.asked.continues?.second],
        prior ? [prior, edge, ...node.direct] : [edge, ...node.direct],
      ));
    }
    return prefixes.get(scene)!;
  }
  // Only unqualified layer clips search the same sequence scope. Keep every
  // lookup trace, including its misses, before sharing the combined digest.
  interface IClipProof {
    readonly read: ReturnType<typeof readShot>;
    readonly lookup: string;
    readonly dependency: IAutoMovieCompilerDependency;
  }
  let clipProofs: Map<string, IClipProof> | undefined;
  function shotDependency(index: number): IAutoMovieCompilerDependency {
    const result = reads[index]!;
    const { shot, lookup } = selected[index]!;
    const digest = result.value && lookup?.complete ? lookup.digest : null;
    if (clipProofs && digest !== null) {
      const known = clipProofs.get(shot.id);
      if (known?.read === result && known.lookup === digest) return known.dependency;
    }
    const read = shared.get(result);
    const inputs = lookup ? [lookup, read] : [read];
    if (result.value) inputs.push(shared.get(result.value.staging));
    const dependency = combine(["shot", shot], inputs);
    if (clipProofs && digest !== null && dependency.complete)
      clipProofs.set(shot.id, { read: result, lookup: digest, dependency });
    return dependency;
  }
  function dependencies(index: number): readonly IAutoMovieCompilerDependency[] {
    const projection = reads[index]!.value;
    const rows: IAutoMovieCompilerDependency[] = [shotDependency(index)];
    const scene = scenes[index];
    if (scene) rows.push(prefix(scene, projection?.chain));
    const report = reports.get(index);
    if (report) rows.push(report);
    return rows;
  }
  const entryDependencies = track
    ? new Map<string, readonly IAutoMovieCompilerDependency[]>()
    : undefined;
  let next: number = 0;
  /** The layout plays the first of a repeated id and leaves the others out. */
  function keep(
    id: string,
    binding: IBinding | null,
    index: number,
  ): void {
    if (ranges.has(id)) return;
    ranges.set(id, binding && binding.range);
    if (binding) bindings.set(id, binding);
    entryDependencies?.set(id, dependencies(index));
  }
  for (const [index, entry] of sequence.entries.entries()) {
    if (entry.type !== "play") {
      if (!ranges.has(entry.id)) ranges.set(entry.id, null);
      continue;
    }
    const selIndex: number = next++;
    const bound: ReturnType<typeof bindShot> = bounds[selIndex]!;
    const { value, warnings } = bound;
    if (!bound.success && !value)
      failures.set(index, { success: false, value, errors: bound.errors, ...(warnings ? { warnings } : {}) });
    else gather(found, bound, index);
    keep(entry.id, value, selIndex);
  }
  if (track && reads.length - next > 1 && cache.shots.size < reads.length)
    clipProofs = new Map();
  for (const [i, layer] of (sequence.layers ?? []).entries()) for (
    const [j, clip] of
    layer.clips.entries()
  ) {
    const selIndex: number = next++;
    keep(
      clip.id,
      gather(found, bounds[selIndex]!, ["layers", i, "clips", j]),
      selIndex,
    );
  }
  const edit: IEdit | null = gather(
    found,
    layoutEdit(sequence, ranges, failures, request.debit),
  );
  return conclude<IBoundEdit | null>(
    edit && {
      sequence,
      edit,
      bindings,
      sequenceDependency,
      ...(entryDependencies && { entryDependencies }),
    },
    found,
  );
}
