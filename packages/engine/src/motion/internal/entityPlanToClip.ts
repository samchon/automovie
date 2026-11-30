import type {
  IAutoMovieClip,
  IAutoMovieMotionToClip,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { windowSampleTimes } from "./windowSampleTimes";

export function entityPlanToClip<Link extends string>(
  props: IAutoMovieMotionToClip.IEntityProps<Link>,
): IAutoMovieClip {
  const { id, node, plan, window = plan, sampleRate = 24 } = props;
  const duration: number = window.to - window.from;
  if (!(duration > 0 && duration < Infinity))
    throw new RangeError(
      "The entity clip needs a finite positive shot window.",
    );
  const start: number = Math.max(window.from, plan.from);
  const end: number = Math.min(window.to, plan.to);
  if (!(start <= end))
    throw new RangeError("The entity plan must overlap its shot window.");
  if (sampleRate !== null && !(sampleRate > 0 && sampleRate < Infinity))
    throw new RangeError(
      "The entity clip needs a finite positive sample rate.",
    );

  const filmTimes: Set<number> = new Set(
    sampleRate === null
      ? [start, end]
      : windowSampleTimes(start, end, sampleRate),
  );
  for (const instant of plan.instants)
    if (instant.seconds >= start && instant.seconds <= end)
      filmTimes.add(instant.seconds);

  const times: number[] = [];
  const positions: number[] = [];
  const rotations: number[] = [];
  let previous: number = -Infinity;
  for (const seconds of [...filmTimes].sort((a, b) => a - b)) {
    const local: number = seconds - window.from;
    if (local <= previous)
      throw new RangeError(
        "The shot clock cannot represent distinct entity keys.",
      );
    previous = local;
    const { position, rotation }: IAutoMovieRigidTransform =
      plan.pose(seconds).root;
    times.push(local);
    positions.push(position.x, position.y, position.z);
    rotations.push(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  return {
    id,
    name: props.name ?? null,
    duration,
    loop: false,
    tracks: [
      {
        channel: { kind: "node", node, path: "translation" },
        interpolation: "linear",
        times,
        values: positions,
      },
      {
        channel: { kind: "node", node, path: "rotation" },
        interpolation: "linear",
        times: [...times],
        values: rotations,
      },
    ],
  };
}
