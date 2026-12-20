import { AutoMovieGeometryAnimationChannelsOperations } from "@automovie/geometry";
const canBlendDifference = AutoMovieGeometryAnimationChannelsOperations.canBlendDifference;

/** Prepare the linear blend between fixed keyframe channels. */
export function prepareLerpChannelValues(
  a: number[],
  b: number[],
): (u: number) => number[] {
  const components: ((u: number) => number)[] = a.map((start, index) => {
    const end: number = b[index]!;
    const difference: number = end - start;
    return canBlendDifference(start, end, difference)
      ? (u) => start + difference * u
      : (u) => (1 - u) * start + u * end;
  });
  return (u) => components.map((read) => read(u));
}
