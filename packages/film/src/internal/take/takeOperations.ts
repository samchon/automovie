import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieMotionTakeProvenance,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { ProductionReader } from "../reader/ProductionReader";
import { playedFrame } from "./playedFrame";
import { readTake } from "./readTake";
import { resolveAnchor } from "./resolveAnchor";
import { takePrefix } from "./takePrefix";
import { validTake } from "./validTake";

export function takeOperations(
  request: IAutoMovieCompilerRequest,
): Pick<IAutoMovieCompilerFilm, "readTake" | "save" | "branch" | "admit"> {
  function fail(reason: string): ReturnType<typeof refuse> {
    return refuse(
      "film.take",
      "take",
      ["take"],
      null,
      "An independently reproducible take",
      reason,
      "Reopen the original artifact and its matching production, source and provider revisions.",
    );
  }
  function same(a: unknown, b: unknown): boolean {
    return request.run<boolean, AutoMovieFilmFindingKind>({}, (
      context: IAutoMovieCompilerQueryContext,
    ) =>
      ({ success: true, value: context.digest(a) === context.digest(b) })).value === true;
  }
  function save(
    input: IAutoMovieCompilerFilm.ISave,
  ): ReturnType<IAutoMovieCompilerFilm["save"]> {
    const { production, productionId, take, source, provenance, anchor } = input;
    if (!(production instanceof
      ProductionReader))
      return fail("take-anchor: unknown retained production");
    const { entry, outputSeconds, side } = anchor.saved;
    const checked: ReturnType<typeof resolveAnchor> = resolveAnchor(
      production.bound.edit,
      entry,
      outputSeconds,
      side,
    );
    if (!checked.success) return checked;
    if (!same(checked.value, anchor))
      return fail("take-anchor: mismatched occurrence or clock");
    if (!takePrefix(production, anchor.saved))
      return fail("take-anchor: unavailable join");
    const value: IAutoMovieMotionTake = {
      version: 1,
      production: productionId,
      take,
      source,
      replay: "authored",
      anchor: checked.value.saved,
      provenance,
    };
    if (
      !validTake(value) ||
      !provenance.files.some((
      file: IAutoMovieMotionTakeProvenance.IFile,
    ): boolean => file.path === source.module)
    )
      return fail("take-provenance: invalid or incomplete source identity");
    return { success: true, value: structuredClone(value) };
  }
  function admit(
    input: IAutoMovieCompilerFilm.ITake,
  ): ReturnType<IAutoMovieCompilerFilm["admit"]> {
    const parsed: ReturnType<typeof readTake> = readTake(input.artifact);
    if (!parsed.success) return parsed;
    if (AutoMovieGeometryPicture.digestAutoMovieBytes(input.artifact) !== "sha256:" + input.file.sha256 ||
      !validTake({ ...parsed.value, parent: input.file })) return fail("take-provenance: artifact bytes or path changed");
    if (parsed.value.parent)
      return fail("take-provenance: branch the saved original take");
    if (!(input.production instanceof
      ProductionReader))
      return fail("take-anchor: unknown retained production");
    const { entry, outputSeconds, side } = parsed.value.anchor;
    const resolved: ReturnType<typeof resolveAnchor> = resolveAnchor(
      input.production.bound.edit,
      entry,
      outputSeconds,
      side,
    );
    if (!resolved.success) return resolved;
    const expected: ReturnType<typeof save> = save({
      ...input,
      anchor: resolved.value,
    });
    if (!expected.success) return expected;
    return same(expected.value, parsed.value)
      ? parsed
      : fail("take-provenance: replay inputs or anchor changed");
  }
  function branch(
    input: IAutoMovieCompilerFilm.IBranch,
  ): ReturnType<IAutoMovieCompilerFilm["branch"]> {
    const original: ReturnType<typeof admit> = admit(input.parent);
    if (!original.success) return original;
    if (
      input.productionId !== original.value.production ||
      input.take === original.value.take
    )
      return fail("take-provenance: branch requires a distinct take in the original production");
    const saved: ReturnType<typeof save> = save({
      ...input,
      anchor: input.join,
    });
    if (!saved.success) return saved;
    const anchor: IAutoMovieMotionTakeAnchor = original.value.anchor;
    const parent: typeof input.parent.production = input.parent.production;
    const child: typeof input.production = input.production;
    if (!(parent instanceof ProductionReader &&
      child instanceof ProductionReader) ||
      !same(anchor, saved.value.anchor) || !same(takePrefix(parent, anchor), takePrefix(child, anchor)))
      return fail("take-provenance: changed staging or event before the join");
    for (let i: number = 0; i < parent.bound.edit.count; ++i) {
      const prior: ReturnType<typeof parent.frame> = parent.frame(i);
      if (!prior.success)
        return fail("take-provenance: unavailable parent frame");
      const t: number = prior.value.productionSecond;
      if (
        t > anchor.outputSeconds ||
        (t === anchor.outputSeconds &&
        anchor.side === "before")
      )
        break;
      const current: ReturnType<typeof child.frame> = child.frame(i);
      if (
        !current.success ||
        !same(playedFrame(prior.value), playedFrame(current.value))
      )
        return fail("take-provenance: changed played frame before the join");
    }
    const value: IAutoMovieMotionTake = {
      ...saved.value,
      parent: { ...input.parent.file },
    };
    if (input.saved) {
      const parsed: ReturnType<typeof readTake> = readTake(input.saved);
      if (!parsed.success) return parsed;
      if (!same(value, parsed.value))
        return fail("take-provenance: saved branch or parent changed");
    }
    return { success: true, value };
  }
  return { readTake, save, admit, branch };
}
