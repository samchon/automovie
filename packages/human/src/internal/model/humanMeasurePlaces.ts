import type { AutoMovieHumanJointName } from "@automovie/interface";

import type { IHumanMeasure } from "./IHumanMeasure";

/** Every place of a measure between joints, with whether it is the far end of the segment. */
export function humanMeasurePlaces(
  { paths, tip }: IHumanMeasure.IJoint,
): readonly { readonly joint: AutoMovieHumanJointName; readonly tip: boolean }[] {
  return paths.flatMap((path) =>
    path.map((joint, index) => ({
      joint,
      tip: tip === true && index === path.length - 1,
    })),
  );
}
