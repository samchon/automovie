import type { AutoMovieMatrix3Tuple, IAutoMovieHumanF1, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1NeutralShoulder } from "../../../generation/AutoMovieHumanF1NeutralShoulder";
import { AutoMovieHumanF1NeutralThumb } from "../../../generation/AutoMovieHumanF1NeutralThumb";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { LAYER_MM } from "./LAYER_MM";

export function neutralTarget(
  built: IAutoMovieHumanF1.IAssembly,
): (name: string) => AutoMovieMatrix3Tuple {
  const thumb: AutoMovieMatrix3Tuple = AutoMovieHumanF1NeutralThumb.rotation(
    built,
    LAYER_MM,
  );
  const shoulder: AutoMovieMatrix3Tuple =
    AutoMovieHumanF1NeutralShoulder.rotation(
      built,
      AutoMovieHumanSegmentFrame.IDENTITY,
      LAYER_MM,
    );
  return (name: string): AutoMovieMatrix3Tuple => {
    if (name === "thumb.metacarpal") return thumb;
    if (name === "humerus") return shoulder;
    // The toes keep the standing reference's floor contact: their reference rotation.
    if (/toe\.(proximal|distal)$/.test(name))
      return AutoMovieHumanF1Placing.CHAIN.find(
        (segment: IAutoMovieHumanSegmentJoint): boolean =>
          segment.name === name,
      )!.rotation;
    if (AutoMovieHumanF1Placement.BOUND.includes(name))
      return AutoMovieHumanSegmentFrame.IDENTITY;
    throw new Error("f1 neutral: " + name + " is not a bound joint");
  };
}
