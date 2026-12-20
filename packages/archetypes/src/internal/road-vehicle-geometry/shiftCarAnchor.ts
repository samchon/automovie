import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { CarDimension } from "./CarDimension";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";


type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The anchor moved on by more metres along each axis, after its own offset. */
export function shiftCarAnchor(
  anchor: Bind<IAutoMovieModelAnchor>,
  offset: Bind<Partial<IAutoMovieVector3>>,
): Bind<IAutoMovieModelAnchor> {
  const { x = 0, y = 0, z = 0 } = anchor.offset ?? {};
  return {
    ...anchor,
    offset: {
      x: { operator: "+", left: x, right: offset.x ?? 0 },
      y: { operator: "+", left: y, right: offset.y ?? 0 },
      z: { operator: "+", left: z, right: offset.z ?? 0 },
    },
  };
}
