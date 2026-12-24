import type {
  IAutoMovieCompilerMotion,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IPreparedMotionTake } from "./IPreparedMotionTake";
import { prepareMotionTake } from "./prepareMotionTake";
import { replayMotionTake } from "./replayMotionTake";
import { resolveMotionTakePath } from "./resolveMotionTakePath";
import { writeMotionTakeArtifact } from "./writeMotionTakeArtifact";

/**
 * Load and bind the authored inputs for a reproducible motion take.
 *
 * Save, reopen or branch one installed production's take. Omit
 * `create` to reopen and sample the same runtime at any source second. Only
 * explicitly selected trusted source modules may supply owner inputs.
 */
export async function openMotionTake(
  props: AutoMovieHostMotionTake.IOpenInput,
): Promise<
  IAutoMovieResult<
    AutoMovieHostMotionTake.IOpenResult,
    IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding,
    AutoMovieHostMotionTake.IOpenFallback | null
  >
> {
  const prepared: IAutoMovieResult<
    IPreparedMotionTake,
    IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding,
    AutoMovieHostMotionTake.IOpenFallback | null
  > = await prepareMotionTake(props);
  if (!prepared.success) return prepared;
  const { root, take, cut }: IPreparedMotionTake = prepared.value;
  const compiled: ReturnType<typeof replayMotionTake> = replayMotionTake(cut);
  const warnings: (IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding)[] = [
    ...(prepared.warnings ?? []),
    ...(compiled.warnings ?? []),
  ];
  if (!compiled.success) return { ...compiled, value: { cut }, warnings };
  const { continuation, restaged }: IPreparedMotionTake = prepared.value;
  const replay: AutoMovieHostMotionTake.IReplay = {
    ...compiled.value,
    ...(continuation && { continuation }),
    ...(restaged && { restaged }),
  };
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
