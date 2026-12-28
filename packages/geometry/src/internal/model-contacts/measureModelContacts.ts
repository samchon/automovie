import type {
  IAutoMovieMeasureModelContacts,
  IAutoMovieModel,
  IAutoMovieModelContact,
  IAutoMovieModelPart,
} from "@automovie/interface";

import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { measureContactPair } from "./measureContactPair";
import { surveyed } from "./surveyed";

const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;

export function measureModelContacts(
  model: IAutoMovieModel,
  options: IAutoMovieMeasureModelContacts.IOptions,
): IAutoMovieModelContact[] {
  const contact: number = options.contact;
  if (contact < 0)
    throw new Error(
      "Model contacts need a nonnegative contact distance in metres.",
    );
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    modelPartMatrices(model);
  const parts: IPlacedContactPart[] = model.parts.map(
    (part: IAutoMovieModelPart): IPlacedContactPart => {
      const label: string = `model contact part "${part.id}"`;
      return surveyed(
        part.id,
        label,
        placeModelPartMesh(
          realizeGeometry(part.geometry, "complete").mesh,
          matrices.get(part) ?? null,
          label,
        ),
      );
    },
  );
  const contacts: IAutoMovieModelContact[] = [];
  for (let first: number = 0; first < parts.length; ++first)
    for (let second: number = first + 1; second < parts.length; ++second)
      contacts.push(
        measureContactPair(parts[first]!, parts[second]!, contact),
      );
  return contacts;
}
