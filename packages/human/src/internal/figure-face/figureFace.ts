import {
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { HUMAN_FIGURE_PARTS } from "../model/HUMAN_FIGURE_PARTS";
import { FACE_MATERIALS } from "./FACE_MATERIALS";
import type { IFaceFrame } from "./IFaceFrame";
import type { IFaceMark } from "./IFaceMark";
import { browMark } from "./browMark";
import { eyeMarks } from "./eyeMarks";
import { frameFace } from "./frameFace";
import { mouthMark } from "./mouthMark";
import { noseMark } from "./noseMark";

/**
 * Draw the face of the polygon figure: eyes, pupils, brows, a nose and a mouth on its head.
 *
 * Every mark is an ordinary part on the link of the head. Its morph targets follow the weights of
 * the face and the turns of the eyes in the rig of the person, so whatever plays that rig moves
 * the face too. A weight without a mark moves nothing, and who draws the model reports it.
 *
 * @param head The drawn head in the frame of its link: +X left, +Y up, +Z ahead.
 * @param eyes Centres of the eyes in the same frame, or `null` where they are not measured. The
 *   weights `eyeLook*` then turn the eyes, as in the rig of such a person.
 */
export function figureFace(
  head: IAutoMovieMesh,
  eyes: IFaceFrame["eyes"] | null,
): Pick<IAutoMovieModel, "parts" | "materials"> & Required<Pick<IAutoMovieModel, "fits">> {
  const frame: IFaceFrame = frameFace(head, eyes, HUMAN_FIGURE_PARTS.sites);
  const marks: readonly IFaceMark[] = [
    ...eyeMarks(frame, "left"),
    browMark(frame, "left"),
    ...eyeMarks(frame, "right"),
    browMark(frame, "right"),
    noseMark(frame),
    mouthMark(frame),
  ];
  const seat = AutoMovieGeometryMeshBuildingOperations.prepareMeshSeat(head);
  const parts: readonly IAutoMovieModelPart[] = marks.flatMap(
    ({ id, site, mesh, material }): readonly IAutoMovieModelPart[] => {
      const laid: IAutoMovieMesh | null = seat(mesh, {
        position: site, rotation: AutoMovieGeometryQuaternion.identity(),
      });
      // A mark whose place lies beside the head has nothing to be drawn on.
      return laid === null ? [] : [{
        id, name: id, material: FACE_MATERIALS[material].id, attachedBone: HUMAN_FIGURE_PARTS.head, transform: null,
        geometry: { type: "mesh", mesh: laid },
      }];
    },
  );
  return {
    parts: [...parts],
    materials: Object.values(FACE_MATERIALS),
    // The marks lie in the head and over one another, at rest and in every expression.
    fits: [{ parts: [HUMAN_FIGURE_PARTS.head, ...parts.map(({ id }) => id)] }],
  };
}
