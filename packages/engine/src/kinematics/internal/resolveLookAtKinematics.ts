import {
  AutoMovieArkitChannel,
  AutoMovieExpressionPreset,
  AutoMovieHumanoidBone,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieLookAt,
  type IAutoMovieLookAtBone,
  type IAutoMovieMotionSample,
} from "@automovie/interface";

import { AutoMovieEngineGazePresetChannels } from "../AutoMovieEngineGazePresetChannels";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * Turn the gaze channels of a sampled expression into eye-bone rotations, for a
 * model whose IAutoMovieLookAt is `"bone"`.
 *
 * Each eye channel's weight is its gaze preset's expansion
 * (AutoMovieEngineGazePresetChannels) times the preset intensity, replaced by the
 * expression's own blendshape for that channel when it lists one, and clamped
 * to `[0, 1]`, the rules the viewer's morph
 * expansion applies. A weight scales the declared range in its direction
 * linearly. Each eye's flexion, positive down, is `down · verticalDown − up ·
 * verticalUp`; its twist, positive toward the model's own left, is `out ·
 * horizontalOuter − in · horizontalInner` on the left eye and `in ·
 * horizontalInner − out · horizontalOuter` on the right, since the left eye
 * looks out toward the left and the right eye looks in. The bone's declared
 * axes, or the host table's, decide what those clinical angles rotate about
 * when the pose is resolved.
 *
 * The turn adds to the angles the pose authors on `leftEye` and `rightEye`; an
 * eye the pose does not author joins it only when its turn is nonzero. The
 * channels move from the expression to the bones: a gaze preset becomes
 * `"neutral"` and the eye channels leave the blendshape list, so morphs and
 * expression sinks no longer receive them.
 *
 * Returns `sample` itself when `lookAt` is absent or `"expression"`, or when
 * the expression carries no gaze channel; otherwise a new sample that shares
 * the untouched joints and root with `sample`.
 * Parameter sample: A sampled pose and expression, as from `sampleMotion`.
 * Parameter lookAt: The model's gaze declaration, or `undefined` for none.
 */
export function resolveLookAtKinematics(
  sample: IAutoMovieMotionSample,
  lookAt: IAutoMovieLookAt | undefined,
): IAutoMovieMotionSample {
  const expression: IAutoMovieExpression | null = sample.expression;
  if (lookAt?.type !== "bone" || expression === null) return sample;
  // A hoisted function declaration does not see the narrowing above.
  const range: IAutoMovieLookAtBone = lookAt;

  const preset: readonly (readonly [AutoMovieArkitChannel, number])[] | null =
    (
      AutoMovieEngineGazePresetChannels as Partial<
        Record<
          AutoMovieExpressionPreset,
          readonly (readonly [AutoMovieArkitChannel, number])[]
        >
      >
    )[expression.preset] ?? null;
  const listed: IAutoMovieBlendshapeChannel[] = (
    expression.blendshapes ?? []
  ).filter((channel: IAutoMovieBlendshapeChannel): boolean =>
    GAZE_CHANNELS.has(channel.channel),
  );
  if (preset === null && listed.length === 0) return sample;

  const weights: Map<AutoMovieArkitChannel, number> = new Map();
  const intensity: number = AutoMovieEngineMath.clampUnitInterval(
    expression.intensity,
  );
  for (const [channel, factor] of preset ?? [])
    weights.set(
      channel,
      Math.max(
        weights.get(channel) ?? 0,
        AutoMovieEngineMath.clampUnitInterval(intensity * factor),
      ),
    );
  for (const channel of listed)
    weights.set(
      channel.channel,
      AutoMovieEngineMath.clampUnitInterval(channel.weight),
    );
  function weight(channel: AutoMovieArkitChannel): number {
    return weights.get(channel) ?? 0;
  }

  function flexion(eye: IEyeChannels): number {
    return (
      weight(eye.down) * range.verticalDown - weight(eye.up) * range.verticalUp
    );
  }
  const turns: ReadonlyMap<AutoMovieHumanoidBone, ITurn> = new Map([
    [
      "leftEye",
      {
        flexion: flexion(LEFT),
        twist:
          weight(LEFT.out) * range.horizontalOuter -
          weight(LEFT.in) * range.horizontalInner,
      },
    ],
    [
      "rightEye",
      {
        flexion: flexion(RIGHT),
        twist:
          weight(RIGHT.in) * range.horizontalInner -
          weight(RIGHT.out) * range.horizontalOuter,
      },
    ],
  ]);

  const joints: IAutoMovieJointPose[] = sample.pose.joints.map(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
      const turn: ITurn | undefined = turns.get(joint.bone);
      return turn === undefined
        ? joint
        : {
            ...joint,
            flexion: add(joint.flexion, turn.flexion),
            twist: add(joint.twist, turn.twist),
          };
    },
  );
  for (const [bone, turn] of turns)
    if (
      (turn.flexion !== 0 || turn.twist !== 0) &&
      !sample.pose.joints.some(
        (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
      )
    )
      joints.push({
        bone,
        flexion: add(null, turn.flexion),
        abduction: null,
        twist: add(null, turn.twist),
      });

  return {
    pose: { ...sample.pose, joints },
    expression: {
      preset: preset === null ? expression.preset : "neutral",
      intensity: expression.intensity,
      blendshapes:
        expression.blendshapes === null
          ? null
          : expression.blendshapes.filter(
              (channel: IAutoMovieBlendshapeChannel): boolean =>
                !GAZE_CHANNELS.has(channel.channel),
            ),
    },
  };
}

/*
 * One eye's four gaze channels.
 */
interface IEyeChannels {
  /*
   * Turns the eye up.
   */
  up: AutoMovieArkitChannel;

  /*
   * Turns the eye down.
   */
  down: AutoMovieArkitChannel;

  /*
   * Turns the eye toward the nose.
   */
  in: AutoMovieArkitChannel;

  /*
   * Turns the eye away from the nose.
   */
  out: AutoMovieArkitChannel;
}

const LEFT: IEyeChannels = {
  up: "eyeLookUpLeft",
  down: "eyeLookDownLeft",
  in: "eyeLookInLeft",
  out: "eyeLookOutLeft",
};

const RIGHT: IEyeChannels = {
  up: "eyeLookUpRight",
  down: "eyeLookDownRight",
  in: "eyeLookInRight",
  out: "eyeLookOutRight",
};

const GAZE_CHANNELS: ReadonlySet<AutoMovieArkitChannel> = new Set([
  ...Object.values(LEFT),
  ...Object.values(RIGHT),
]);

/*
 * Add a turn to an authored angle, keeping `null` (at rest) for no turn.
 */
function add(angle: number | null, turn: number): number | null {
  return angle === null && turn === 0 ? null : (angle ?? 0) + turn;
}

/*
 * One eye's gaze turn in clinical degrees: flexion positive down, twist
 * positive toward the model's own left.
 */
interface ITurn {
  flexion: number;
  twist: number;
}
