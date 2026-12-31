import type {
  IAutoMovieSoundRoom,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFacePlane } from "./IFacePlane";
import type { IReflector } from "./IReflector";
import { facePlane } from "./facePlane";
import { prepareReflectionLoss } from "./prepareReflectionLoss";

/** Prepare the faces of a room for every sound in it, in their declared order. */
export function prepareReflectors(
  room: IAutoMovieSoundRoom,
  planes?: readonly IFacePlane[],
): readonly IReflector[] {
  const lossOf: ReturnType<typeof prepareReflectionLoss> = prepareReflectionLoss(
    room,
  );
  return (room.faces ?? []).flatMap(({ outline, absorption, patches = [] }, index: number): IReflector[] => {
    const plane: IFacePlane | null = planes?.[index] ?? facePlane(outline);
    if (plane === null) return [];
    const loss: IReflector["loss"] = lossOf(absorption);
    const own: IReflector["patches"] = patches.map((patch) => ({
      outline: patch.outline.map(plane.flatten),
      loss: lossOf(patch.absorption),
    }));
    return [{
      ...plane,
      outline: outline.map(plane.flatten),
      corners: outline.map((corner) => layOn(plane, corner)),
      loss,
      patches: own,
      answers: loss !== null || own.some((patch): boolean => patch.loss !== null),
    }];
  });
}

/** Move a corner onto its plane along the axis that `flatten` leaves out, so that its flat place stays. */
function layOn(
  { normal, depth }: IFacePlane,
  corner: IAutoMovieVector3,
): IAutoMovieVector3 {
  const off: number = depth(corner);
  const x: number = Math.abs(normal.x);
  const y: number = Math.abs(normal.y);
  const z: number = Math.abs(normal.z);
  return x >= y && x >= z
    ? { ...corner, x: corner.x - off / normal.x }
    : y >= z
      ? { ...corner, y: corner.y - off / normal.y }
      : { ...corner, z: corner.z - off / normal.z };
}
