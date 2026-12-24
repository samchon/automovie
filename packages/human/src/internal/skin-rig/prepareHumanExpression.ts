import { AutoMovieGeometryRigOperations as Rig } from "@automovie/geometry";
import type {
  IAutoMovieExpressionJoint,
  IAutoMovieModel,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { HUMAN_EXPRESSIONS } from "../face-channels/HUMAN_EXPRESSIONS";
import { HUMAN_FACE_BASE_CHANNELS } from "../face-channels/HUMAN_FACE_BASE_CHANNELS";
import { readHumanFaceStandIn } from "../face-channels/readHumanFaceStandIn";

/**
 * Prepare the reading of a sample's expression as weights of shapes and turns of joints.
 *
 * A named expression spreads over its channels, and the one that it takes over from adds
 * to it. A listed channel replaces what they give it. A channel past the 52 that moves a
 * joint of this face is one it shows itself. Every other one plays on its neighbours, over
 * what they show. Helper follow and forward kinematics stay with the consumers that need
 * them.
 */
export function prepareHumanExpression(
  skeleton: IAutoMovieSkeleton,
  { expressionJoints = [] }: Pick<IAutoMovieModel, "expressionJoints">,
): (sample: IAutoMovieMotionSample) => IHumanExpression {
  const own: ReadonlySet<string> = new Set(
    expressionJoints.map(({ channel }: IAutoMovieExpressionJoint): string => channel)
      .filter((channel: string): boolean => !HUMAN_FACE_BASE_CHANNELS.has(channel)),
  );
  const move: ReturnType<typeof Rig.prepareAddJointMotions> = Rig.prepareAddJointMotions(
    skeleton,
    expressionJoints,
  );
  return (input: IAutoMovieMotionSample): IHumanExpression => {
    const { expression } = input;
    // The face's own further channels return to rest when nothing states them.
    const weights: Map<string, number> = new Map([...own].map((channel: string) => [channel, 0]));
    function add(channel: string, weight: number): void {
      weights.set(channel, unit((weights.get(channel) ?? 0) + weight));
    }
    for (const shown of [expression, expression?.leaving])
      if (shown)
        for (const [channel, share] of HUMAN_EXPRESSIONS[shown.preset] ?? [])
          add(channel, unit(shown.intensity) * share);
    const lacking: (readonly [string, number])[] = [];
    for (const { channel, weight } of expression?.blendshapes ?? []) {
      const others: ReturnType<typeof readHumanFaceStandIn> = own.has(channel)
        ? undefined
        : readHumanFaceStandIn(channel);
      if (others)
        for (const [other, share] of others) lacking.push([other, share * unit(weight)]);
      else weights.set(channel, unit(weight));
    }
    for (const [channel, weight] of lacking) add(channel, weight);
    const pose: IAutoMoviePose = move(
      input.pose,
      expressionJoints.map(({ channel }: IAutoMovieExpressionJoint): number => weights.get(channel) ?? 0),
    );
    return { sample: pose === input.pose ? input : { pose, expression }, weights };
  };
}

function unit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

interface IHumanExpression {
  sample: IAutoMovieMotionSample;
  weights: Map<string, number>;
}
