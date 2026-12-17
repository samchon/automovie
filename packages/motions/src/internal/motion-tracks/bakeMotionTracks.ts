import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieMotionTracks } from "../../primitives/human/perform/AutoMovieMotionTracks";
import { readHumanVerdictInspection } from "../verdict-inspection/readHumanVerdictInspection";

/** Sample the displayed clock, copying readers that reuse mutable output. */
export function bakeMotionTracks(
  input: AutoMovieMotionTracks.IInput,
): AutoMovieMotionTracks.IBaked {
  const { performance, start = 0, end = performance.end } = input.source;
  const poses: Map<string, (t: number) => IAutoMoviePose> = new Map();
  for (const { subject } of performance.performers)
    poses.set(subject, performance.pose(subject));
  const props: Map<string, (t: number) => IAutoMovieRigidTransform> = new Map();
  for (const subject of new Set(input.props))
    props.set(subject, performance.prop(subject));
  const samples: AutoMovieMotionTracks.ISample[] = [];
  for (const time of new Set(input.times)) {
    if (time < 0 || time > end - start)
      throw new RangeError(`Motion sample ${time} s outside the displayed window`);
    const t: number = start + time;
    const samplePoses: Record<string, IAutoMoviePose> = Object.create(null);
    const sampleProps: Record<string, IAutoMovieRigidTransform> = Object.create(
      null,
    );
    for (const [subject, read] of poses)
      samplePoses[subject] =
      structuredClone(read(t));
    for (const [subject, read] of props)
      sampleProps[subject] =
      structuredClone(read(t));
    samples.push({ time, poses: samplePoses, props: sampleProps });
  }
  return { samples, verdicts: readHumanVerdictInspection(input.source) };
}
