import { armAt as armOf } from "../../../internal/whole-body/armAt";

/** The shipped `armAt` for the person `a`. */
export function armAt(swing: number, elbow: number, out?: number): armOf.IPlace {
  return armOf("a", swing, elbow, out);
}
