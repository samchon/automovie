import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";
import { cutCarRearDoor } from "./cutCarRearDoor";

/**
 * The body's edge behind the last side door in the car's side view, from the floor up to
 * the belt line: over the wheel as a rear door is cut there, or upright.
 */
export function outlineCarDoorEnd(
  l: ICarLayout,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, CarDimension>[] {
  const top = { x: l.z.doorEnd, y: l.belt };
  if (!l.body.passes) return [{ x: l.z.doorEnd, y: l.floor }, top];
  const { foot, head } = cutCarRearDoor(l, 0);
  return [foot, head, top];
}
