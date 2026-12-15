import type { IPreparedMotionTake } from "./IPreparedMotionTake";
import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieConstraintError,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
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
  props: AutoMovieHostMotionTake.IOpenInput,
): Promise<
  IAutoMovieResult<
    AutoMovieHostMotionTake.IOpenResult,
    IAutoMovieConstraintError | IAutoMovieMotionError,
    AutoMovieHostMotionTake.IOpenFallback | null
  >
> {
  const prepared: IAutoMovieResult<
    IPreparedMotionTake,
    IAutoMovieConstraintError | IAutoMovieMotionError,
    AutoMovieHostMotionTake.IOpenFallback | null
  > = await prepareMotionTake(props);
  if (!prepared.success) return prepared;
  const { root, take, recipe, cut, parent, parentCut }: IPreparedMotionTake =
    prepared.value;
  const compiled: IAutoMovieResult<
    AutoMovieHostMotionTake.IReplay,
    IAutoMovieConstraintError | IAutoMovieMotionError,
    AutoMovieHostMotionTake.IReplay | null
  > = replayMotionTake(root, recipe, cut.anchor, parent);
  const warnings: (IAutoMovieConstraintError | IAutoMovieMotionError)[] = [
    ...(prepared.warnings ?? []),
    ...(compiled.warnings ?? []),
  ];
  if (!compiled.success)
    return {
      ...compiled,
      value: {
        cut,
        ...(compiled.value === null ? {} : { replay: compiled.value }),
      },
      ...(warnings.length !== 0 ? { warnings } : {}),
    };
  const replay: AutoMovieHostMotionTake.IReplay = compiled.value;
  if (parentCut && replay.branchStart !== undefined) {
    const aligned: IAutoMovieResult<null, IAutoMovieConstraintError> =
      verifyMotionTakeEditPrefix(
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
          replay: {
            source: replay.source,
            branchStart: replay.branchStart,
            performanceAt: (): AutoMovieHostMotionTake.IPerformance =>
              replay.source,
          },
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
