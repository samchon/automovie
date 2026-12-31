import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Admit stage ids and part intervals once before reading any stage. */
export function prepareBuildup(
  buildup: IAutoMovieBuildup,
): IAutoMovieResult<IAutoMovieBuildup.IPrepared, IAutoMovieConstraintError, null> {
  const stages: IAutoMovieBuildup.IStage[] = new Array(buildup.stages.length);
  const positions: Map<string, number> = new Map();
  for (let index: number = 0; index < buildup.stages.length; ++index) {
    const { id, label }: IAutoMovieBuildup.IStage = buildup.stages[index]!;
    if (positions.has(id))
      return refuse(
        "type", `buildup.stages[${index}].id`, id,
        "A unique stage id.",
        `Build-up stage "${id}" is declared twice`,
        "Give each stage a distinct id.",
      );
    positions.set(id, index);
    stages[index] = { id, label };
  }

  const partCount: number = buildup.parts.length;
  const parts: IAutoMovieBuildup.IPart[] = new Array(partCount);
  const enterIndices: Int32Array = new Int32Array(partCount);
  const leaveIndices: Int32Array = new Int32Array(partCount);
  for (let index: number = 0; index < partCount; ++index) {
    const { pattern, enters: rawEnters, leaves: rawLeaves }: IAutoMovieBuildup.IPart =
      buildup.parts[index]!;
    const part: IAutoMovieBuildup.IPart = {
      pattern,
      enters: rawEnters,
      leaves: rawLeaves,
    };
    parts[index] = part;
    const enters: number | undefined =
      part.enters === null ? -1 : positions.get(part.enters);
    const leaves: number | undefined =
      part.leaves === null ? stages.length : positions.get(part.leaves);
    if (enters === undefined || leaves === undefined) {
      const field: "enters" | "leaves" = enters === undefined
        ? "enters"
        : "leaves";
      return refuse(
        "type",
        `buildup.parts[${index}].${field}`,
        part[field],
        "A declared stage id or null.",
        `Build-up part "${part.pattern}" names undeclared stage "${part[field]}"`,
        "Choose a stage declared by this build-up.",
      );
    }
    if (leaves <= enters)
      return refuse(
        "temporal", `buildup.parts[${index}].leaves`, part.leaves,
        "A stage that follows the part's entry.",
        `Build-up part "${part.pattern}" leaves at "${part.leaves}", which does not come after it enters at "${part.enters}"`,
        "Choose a later stage or keep the part through the last stage.",
      );
    enterIndices[index] = enters;
    leaveIndices[index] = leaves;
  }

  return {
    success: true,
    value: {
      positions: new Map(positions),
      at(
        stage: string,
      ): IAutoMovieResult<IAutoMovieBuildupState, IAutoMovieConstraintError, null> {
        const index: number | undefined = positions.get(stage);
        if (index === undefined)
          return refuse(
            "type", "stage", stage, "A declared stage id.",
            `Build-up has no stage "${stage}"`,
            "Select a stage named by the build-up.",
          );
        const present: IAutoMovieBuildup.IPart[] = [];
        const absent: IAutoMovieBuildup.IPart[] = [];
        for (let partIndex: number = 0; partIndex < partCount; ++partIndex) {
          const part: IAutoMovieBuildup.IPart = parts[partIndex]!;
          if (
            enterIndices[partIndex]! <= index && index < leaveIndices[partIndex]!
          )
            present.push({ ...part });
          else absent.push({ ...part });
        }
        return {
          success: true,
          value: { stage: { ...stages[index]! }, index, present, absent },
        };
      },
    },
  };
}

function refuse(
  kind: IAutoMovieConstraintError["kind"],
  path: string,
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        severity: "error",
        kind,
        path,
        value,
        expected,
        reason,
        fix,
      },
    ],
  };
}
