import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { projectHumanRelief } from "./projectHumanRelief";

/**
 * Draw the extensor expansion and the opposing flexion crease proximal
 * to the distal joint. The thumb and hallux have no middle phalanx.
 *
 * ESTIMATE. Stay on the distal two fifths of the preceding bone on a
 * digit with two phalanges, past the root or ring measurement. Else
 * start a quarter of a bone beyond the proximal joint. The crease takes
 * the distal half of this span. Its depth and the tendon height are one
 * sixteenth of this digit's local half thickness. The tendon occupies
 * the inner half of the dorsal mark, the fold spans the opposite pad.
 */
export function sketchHumanDigitRelief(
  form: IHumanDigitForm, tube: IHumanLimbTube,
): { readonly extensor: IHumanSkinSketch; readonly crease: IHumanSkinSketch } {
  const joint: number = form.joints.length - 1;
  const length: number = joint === 2 ? 2 / 5 : 3 / 4;
  const middle: number = joint - length / 2;
  const mark = form.skin.swellings.jointBack;
  const width: number = mark?.width ?? 60;
  const bearing: number = mark?.direction ?? 90;
  const height: number = AutoMovieGeometrySolidVector.distance(tube.at(middle, 90), tube.at(middle, 270)) / 32;
  return {
    extensor: projectHumanRelief(tube, [joint - length, joint], bearing, width / 2, height),
    crease: projectHumanRelief(tube, [middle, joint], bearing + 180, width, -height),
  };
}
