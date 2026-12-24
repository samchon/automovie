import type {
  AutoMovieSkinJoint,
  IAutoMovieBone,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Admit a model's channel-to-joint bindings against its skeleton.
 *
 * The model names its channels itself. Each binding needs a joint among the skeleton's
 * bones and helpers and, only on a helper, a slide; a channel binds a joint once.
 *
 * @param bindings The model's `expressionJoints`.
 * @param skeleton The model's rig, or `null` for an unrigged model.
 * @param path Diagnostic path of `bindings`.
 * @param collector Receives the violations.
 */
export function validateExpressionJoints(
  bindings: readonly IAutoMovieExpressionJoint[],
  skeleton: IAutoMovieSkeleton | null,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const bones: Set<AutoMovieSkinJoint> = new Set(
    (skeleton?.bones ?? []).map(
      (bone: IAutoMovieBone): AutoMovieSkinJoint => bone.bone,
    ),
  );
  const helpers: Set<AutoMovieSkinJoint> = new Set(
    (skeleton?.helpers ?? []).map(
      (helper: IAutoMovieHelperBone): AutoMovieSkinJoint => helper.bone,
    ),
  );
  const seen: Set<string> = new Set();
  bindings.forEach((binding: IAutoMovieExpressionJoint, i: number): void => {
    const bp: string = `${path}[${i}]`;
    const helper: boolean = helpers.has(binding.joint);
    if (!bones.has(binding.joint) && !helper)
      collector.push(
        "type",
        `${bp}.joint`,
        `"${binding.joint}" is neither a bone nor a helper of this model's skeleton`,
        binding.joint,
      );
    const key: string = `${binding.channel}\u0000${binding.joint}`;
    if (seen.has(key))
      collector.push(
        "type",
        bp,
        `"${binding.channel}" binds "${binding.joint}" more than once`,
        binding.channel,
      );
    seen.add(key);
    const slide = binding.translation;
    if (slide === undefined || slide === null) return;
    if (!helper && bones.has(binding.joint))
      collector.push(
        "type",
        `${bp}.translation`,
        `humanoid bone "${binding.joint}" does not slide; carry its translation as the channel's morph target`,
        binding.joint,
      );
  });
}
