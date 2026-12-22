import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanFace } from "./placeHumanFace";
import { prepareHumanBodyField } from "./prepareHumanBodyField";
import { prepareHumanGirthField } from "./prepareHumanGirthField";
import { prepareHumanSkeletonField } from "./prepareHumanSkeletonField";

/**
 * Prepare the map from the space of a preset's drawing to one person.
 *
 * It follows the bones, then the build of the person's sex and bulk, then the
 * girths and the face. Every step is one smooth map of the whole space, so parts
 * that lie on one skin in the drawing lie on one skin on every person.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @returns The new place of a drawn point.
 */
export function prepareHumanPersonField(
  preset: IHumanLoftPreset, joints: IHumanLoftPreset["joints"], parameters: IAutoMovieHumanParameters,
): (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(parameters);
  const bones: ReturnType<typeof prepareHumanSkeletonField> = prepareHumanSkeletonField(preset, joints);
  const build: ReturnType<typeof prepareHumanBodyField> =
    prepareHumanBodyField(preset, measures, humanBodyAnatomySexOf(parameters), bones);
  const shaped = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => build(bones(point));
  const own: ReturnType<typeof prepareHumanGirthField> = prepareHumanGirthField(preset, {
    measures, given: parameters.body.anatomy, places: placeHumanFace(preset, joints, parameters, measures),
  }, shaped);

  // An eyeball has one size. The skin next to it slides over it with the lids and keeps its distance from the middle of it.
  const [from, to]: readonly (AutoMovieVector3Tuple | undefined)[] = [preset.joints.leftEye, joints.leftEye];
  if (!from || !to) return (point) => own(shaped(point));
  // The distances count from where the map itself takes the middle, so a small rest of the map there moves no lid.
  const middle: AutoMovieVector3Tuple = own(shaped(from));
  return (point) => {
    const place: AutoMovieVector3Tuple = own(shaped(point));
    // The left eye stands for both.
    const side: number = point[0] < 0 ? -1 : 1;
    const size: number = Math.hypot(point[0] - side * from[0], point[1] - from[1], point[2] - from[2]);
    if (size >= AWAY) return place;
    const far: number = Math.max(0, (size - NEAR) / (AWAY - NEAR));
    const share: number = far * far * (3 - 2 * far);
    const off: AutoMovieVector3Tuple = [place[0] - side * middle[0], place[1] - middle[1], place[2] - middle[2]];
    const held: AutoMovieVector3Tuple = V.add([side * to[0], to[1], to[2]], V.scale(off, size / (V.norm(off) || 1)));
    return V.combine([[share, place], [1 - share, held]]);
  };
}

/** Millimetres from the middle of an eye up to which the skin keeps its distance to it, and from which on it is free. */
const NEAR: number = humanEyeGlobeDimensions.radial + 1;
const AWAY: number = 2 * humanEyeGlobeDimensions.radial;
