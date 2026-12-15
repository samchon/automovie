import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import type { IPreparedMotionTake } from "./IPreparedMotionTake";
import { prepareMotionTake } from "./prepareMotionTake";
import { replayMotionTake } from "./replayMotionTake";
import { resolveMotionTakePath } from "./resolveMotionTakePath";
import { verifyMotionTakeEditPrefix } from "./verifyMotionTakeEditPrefix";
import { writeMotionTakeArtifact } from "./writeMotionTakeArtifact";

/**
 * Load and bind the authored inputs for a reproducible motion take.
 *
 * Save, reopen or branch one installed production's supported Human take. Omit
 * `create` to reopen and sample the same runtime at any source second. Only
 * explicitly selected trusted source modules may supply owner inputs.
 */
export async function openMotionTake(
  props: AutoMovieCliMotionTake.IOpenInput,
): Promise<IAutoMovieResult<AutoMovieCliMotionTake.IOpenResult, AutoMovieCliMotionTake.IOpenError, AutoMovieCliMotionTake.IOpenFallback | null>> {
  const prepared: Awaited<ReturnType<typeof prepareMotionTake>> =
    await prepareMotionTake(props);
  if (!prepared.success) return prepared;
  const {
    root,
    take,
    recipe,
    cut,
    parent,
    parentCut,
  }: IPreparedMotionTake = prepared.value;
  const compiled: ReturnType<typeof replayMotionTake> = replayMotionTake(
    root,
    recipe,
    cut.anchor,
    parent,
  );
  const warnings: AutoMovieCliMotionTake.IOpenError[] = [
    ...(prepared.warnings ?? []),
    ...(compiled.warnings ?? []),
  ];
  if (!compiled.success)
    return { ...compiled, value: { cut, ...(compiled.value === null ? {} : { replay: compiled.value }) }, ...(warnings.length !== 0 ? { warnings } : {}) };
  const replay: AutoMovieCliMotionTake.IReplay = compiled.value;
  if (parentCut && replay.branchStart !== undefined) {
    const aligned: ReturnType<typeof verifyMotionTakeEditPrefix> = verifyMotionTakeEditPrefix(
      parentCut,
      cut,
      cut.anchor.entry,
      replay.branchStart,
    );
    if (!aligned.success)
      return {
        ...aligned,
        value: {
          cut,
          replay: { source: replay.source, branchStart: replay.branchStart, performanceAt: (): AutoMovieCliMotionTake.IPerformance => replay.source },
        },
        ...(warnings.length !== 0 ? { warnings } : {}),
      };
  }
  if (props.create)
    await writeMotionTakeArtifact(
      await resolveMotionTakePath(root, props.artifact, "create"),
      take,
    );
  return {
    success: true,
    value: { take, replay },
    ...(warnings.length !== 0 ? { warnings } : {}),
  };
}
