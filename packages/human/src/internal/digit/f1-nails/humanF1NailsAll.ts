import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanF1NailsCreate } from "./humanF1NailsCreate";

/**
 * The nails of one side's digits, each from its own digit and the frames, made once.
 *
 * @param families The digits' families at the pose, without their beds.
 * @param frames Every segment's frame at the pose.
 */
export function humanF1NailsAll(families: readonly IAutoMovieHumanConicLoft.IFamily[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>): IAutoMovieHumanF1Nails.IMade[] {
  return families.map(
    (family: IAutoMovieHumanConicLoft.IFamily): IAutoMovieHumanF1Nails.IMade =>
      humanF1NailsCreate(family, frames),
  );
}
