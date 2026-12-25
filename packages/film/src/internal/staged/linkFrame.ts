import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

/** The frame of a link in the world, from the seven numbers of the sample. */
export function linkFrame(
  sample: Pick<IAutoMovieStagedSamplePresent, "frames">,
  link: number,
): IAutoMovieRigidTransform {
  const { frames } = sample;
  const at: number = 7 * link;
  return {
    position: { x: frames[at]!, y: frames[at + 1]!, z: frames[at + 2]! },
    rotation: {
      x: frames[at + 3]!,
      y: frames[at + 4]!,
      z: frames[at + 5]!,
      w: frames[at + 6]!,
    },
  };
}
