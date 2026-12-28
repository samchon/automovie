import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

/** Read the world frame of a link from the packed seven-number buffer of a staged sample. */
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
