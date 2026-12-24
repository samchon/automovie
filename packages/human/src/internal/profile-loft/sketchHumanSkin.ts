import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanFace } from "./face/IHumanFace";
import { drawHumanFace } from "./face/drawHumanFace";
import { sketchHumanBody } from "./limb/sketchHumanBody";

/**
 * Draw every part of one person's skin round the person's joints from the
 * person's measures alone.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @returns The parts by name, and the face with its landmarks. The cavity of the mouth is not among them.
 */
export function sketchHumanSkin(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
): { readonly sketches: Readonly<Record<string, AutoMovieGeometryLoftAssembly.ISketch>>; readonly face: IHumanFace } {
  const face: IHumanFace = drawHumanFace(joints, measures, head);
  return { face, sketches: { ...face.sketches, ...sketchHumanBody(joints, measures, face.sketches.head!) } };
}
