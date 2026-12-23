import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanFace } from "./placeHumanFace";
import { prepareHumanSkeletonField } from "./prepareHumanSkeletonField";

type IMove = (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;

/**
 * Prepare the map from the space of a preset's drawing to one person.
 *
 * It follows the bones, then the face. Every step is one smooth map of the
 * whole space, so parts that lie on one skin in the drawing lie on one skin on
 * every person.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @returns The new place of a drawn point.
 */
export function prepareHumanPersonField(
  preset: IHumanLoftPreset, joints: IHumanLoftPreset["joints"], parameters: IAutoMovieHumanParameters,
): IMove {
  // The skull is one solid and the eyes are what shows of its place. Skeletons
  // differ in where they put the joint of the head, so its parts move with the eyes.
  const [from, to]: readonly (AutoMovieVector3Tuple | undefined)[] = [preset.joints.leftEye, joints.leftEye];
  const { head } = preset.joints;
  const bones: IMove = prepareHumanSkeletonField(preset, from && to && head
    ? { ...joints, head: [head[0], head[1] + to[1] - from[1], head[2] + to[2] - from[2]] } : joints);
  const face: IMove = prepareFace(preset, joints, bones,
    placeHumanFace(preset, joints, parameters, humanBodyAnatomyResolve(parameters)));

  // An eyeball has one size. The skin next to it slides over it with the lids and keeps its distance from the middle of it.
  if (!from || !to) return (point) => face(bones(point));
  // The distances count from where the map itself takes the middle, so a small rest of the map there moves no lid.
  const middle: AutoMovieVector3Tuple = face(bones(from));
  return (point) => {
    const place: AutoMovieVector3Tuple = face(bones(point));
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

/** Millimetres to the third power would leave the spline's system badly scaled. */
const METRES: number = 0.001;

/** One smooth spline that takes the carried landmarks and the eyes to the person's places. */
function prepareFace(
  { landmarks, joints: { leftEye } }: IHumanLoftPreset, joints: IHumanLoftPreset["joints"], bones: IMove,
  places: ReturnType<typeof placeHumanFace>,
): IMove {
  const pairs: (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = Object.entries(places)
    .map(([name, to]) => [landmarks[name as IHumanLoftPreset.Landmark], to]);
  if (!pairs.length) return (point) => point;
  // The places of the lids count from the middle of the person's eye.
  if (leftEye && joints.leftEye) pairs.push([leftEye, joints.leftEye]);
  const source: AutoMovieVector3Tuple[] = [];
  const target: AutoMovieVector3Tuple[] = [];
  for (const [drawn, to] of pairs) {
    const from: AutoMovieVector3Tuple = bones(drawn);
    for (const side of drawn[0] === 0 ? [1] : [1, -1]) {
      source.push([side * METRES * from[0], METRES * from[1], METRES * from[2]]);
      target.push([side * METRES * to[0], METRES * to[1], METRES * to[2]]);
    }
  }
  const { map } = prepareHumanThinPlateSpline(source, target, 3);
  return (point) => {
    const [x, y, z] = map(V.scale(point, METRES), [0, 0, 0]);
    return [x! / METRES, y! / METRES, z! / METRES];
  };
}
