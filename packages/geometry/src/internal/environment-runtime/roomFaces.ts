import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IEnvironmentState } from "./IEnvironmentState";
import { facingArea } from "./facingArea";

/**
 * Read the faces of a room, and measure by material what fills its openings.
 *
 * The layout holds the faces already. A model is measured here only, because few who
 * lay out a building ask for its faces.
 *
 * @returns No face for a space that no building encloses.
 */
export function roomFaces(
  { layout, drawings, rooms }: Pick<IEnvironmentState, "layout" | "drawings" | "rooms">, spaceId: string,
): IAutoMovieEnvironmentRoomFace[] {
  const room = rooms.find((row) => row.spaceId === spaceId);
  return (room?.faces ?? []).map((face) => ({
    ...face,
    openings: face.openings.map((opening) => ({
      ...opening,
      fill: measure(opening.placement, face.normal),
    })),
  }));

  function measure(
    id: string | null,
    normal: IAutoMovieVector3,
  ): IAutoMovieEnvironmentRoomFace.IFill[] {
    if (id === null) return [];
    const { frame, model } = layout.placements.find(
      (placement) => placement.id === id,
    )!;
    const { surfaces, substances, material } = model!.model;
    const direction: IAutoMovieVector3 = rotateVector(
      inverse(frame.rotation),
      normal,
    );
    const areas: Map<AutoMovieModelMaterial | null, number> = new Map();
    for (
      const part of
      drawings.find((drawing) => drawing.placement === id)!.model.parts
    ) {
      const id: string | null = surfaces[part.id] ?? material;
      // An identifier of the model's own says nothing outside the model.
      const substance: AutoMovieModelMaterial | null = id === null
        ? null
        : (substances?.[id] ?? id);
      areas.set(
        substance,
        (areas.get(substance) ?? 0) + facingArea(part, direction),
      );
    }
    return [...areas].map(([substance, area]) => ({
      material: substance,
      area,
    }));
  }
}
