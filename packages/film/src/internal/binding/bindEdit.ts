import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext, IAutoMovieCompilerRequest, IAutoMovieCompilerSelection,
  IAutoMovieFilmSequenceKey, IAutoMovieSequence,
} from "@automovie/interface";

import { playFailure } from "../diagnostics/playFailure";
import { refuse } from "../diagnostics/refuse";
import type { ISourceRange } from "../edit-clock/ISourceRange";
import { layoutEdit } from "../edit-clock/layoutEdit";
import type { IBinding } from "./IBinding";
import type { IBoundEdit } from "./IBoundEdit";
import type { IFilmResult } from "./IFilmResult";
import { bindShot } from "./bindShot";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

export function bindEdit(
  request: IAutoMovieCompilerRequest,
  input: string | IAutoMovieFilmSequenceKey | IAutoMovieSequence,
): IFilmResult<IBoundEdit> {
  const selection: IAutoMovieCompilerSelection<"sequence"> = typeof input === "string" ?
    { target: "sequence", id: input } : input.type === "sequence" ?
      { target: "sequence", id: input.id } : { target: "sequence", id: input.sequenceId, scope: input.scope ?? [] };
  const selected: IAutoMovieCompilerSelection<"shot">[] = [];
  const projection: IFilmResult<IBoundEdit["sequence"] | null> =
    request.run<IBoundEdit["sequence"] | null, AutoMovieFilmFindingKind>({ selection }, (context: IAutoMovieCompilerQueryContext) => {
      const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieSequence> | undefined =
        context.member("sequence", selection.id, selection.scope);
      if (!member) return { success: false, value: null, errors: [{
        domain: "compiler", kind: "edit", producer: "film.edit", severity: "error",
        path: "", value: selection.id, segments: ["sequence"], sources: [], iterations: [],
        expected: "A sequence declared in this scope", reason: "The selected edit is absent.",
        fix: "Choose an available sequence or supply the missing declaration.",
        feasible: { kind: "alternatives", values: context.index("sequence", selection.scope).map((item) => item.id) },
      }] };
      const entries: IBoundEdit["sequence"]["entries"] = member.field("entries")!.value;
      const scope: readonly IAutoMovieCompilerOwner[] = eachOwner(selection);
      for (const entry of entries)
        if (entry.type === "play") selected.push(findScope(context, "shot", entry.shot,
          [...scope, { type: "play", id: entry.id }]));
      const layers: IBoundEdit["sequence"]["layers"] = member.field("layers")?.value;
      for (const layer of layers ?? []) for (const clip of layer.clips)
        selected.push(findScope(context, "shot", clip.shot, scope));
      const profile: IBoundEdit["sequence"]["propagationProfile"] = member.field("propagationProfile")?.value;
      return { success: true, value: { type: "sequence", id: selection.id, name: member.field("name")!.value,
        ...(profile ? { propagationProfile: profile } : {}),
        rate: member.field("rate")!.value, entries, ...(layers ? { layers } : {}) } };
    });
  if (!projection.success) return projection;
  if (!projection.value) return refuse("film.edit", "edit", ["sequence"], selection.id,
    "An existing sequence", "The selected edit is absent.", "Choose a sequence in this scope.");
  const bindings: Map<string, IBinding> = new Map();
  const ranges: Map<string, ISourceRange> = new Map();
  const failures: Map<number, ReturnType<typeof playFailure>> = new Map();
  let next: number = 0;
  for (const [index, entry] of projection.value.entries.entries()) {
    if (entry.type !== "play") continue;
    const bound: IFilmResult<IBinding> = bindShot(request, selected[next++]!);
    if (!bound.success) failures.set(index, bound);
    else {
      bindings.set(entry.id, bound.value);
      ranges.set(entry.id, bound.value.range);
    }
  }
  for (const [i, layer] of (projection.value.layers ?? []).entries()) for (const [j, clip] of layer.clips.entries()) {
    const bound: IFilmResult<IBinding> = bindShot(request, selected[next++]!);
    if (!bound.success) return playFailure(["layers", i, "clips", j], bound);
    bindings.set(clip.id, bound.value);
    ranges.set(clip.id, bound.value.range);
  }
  const result: ReturnType<typeof layoutEdit> = layoutEdit(projection.value, ranges, failures);
  if (!result.success) return result;
  return { success: true, value: { sequence: projection.value, edit: result.value, bindings } };
}
