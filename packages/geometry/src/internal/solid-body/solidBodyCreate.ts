import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import { solidMeshCreate } from "../solid-mesh/solidMeshCreate";

export function solidBodyCreate(
  name: string,
  faces: IAutoMovieSolidBody.IFaceInput[],
): IAutoMovieSolidBody.IBody {
  return {
    name,
    faces: faces.map(
      (f: IAutoMovieSolidBody.IFaceInput): IAutoMovieSolidBody.IFace => ({
        ...f,
        cycles: [],
      }),
    ),
    mesh: solidMeshCreate(),
    blends: [],
  };
}
