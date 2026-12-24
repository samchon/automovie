import type {
  IAutoMovieMeasureModelContacts,
  IAutoMovieModel,
  IAutoMovieModelContact,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import { measureMeshGap } from "../mesh-separation/measureMeshGap";
import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { share } from "./share";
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
          realizeGeometry(part.geometry).mesh,
          matrices.get(part) ?? null,
          label,
        ),
      );
    },
  );
  const contacts: IAutoMovieModelContact[] = [];
  for (let first: number = 0; first < parts.length; ++first)
    for (let second: number = first + 1; second < parts.length; ++second) {
      const here: IPlacedContactPart = parts[first]!;
      const there: IPlacedContactPart = parts[second]!;
      const overlap: boolean = [0, 1, 2].every(
        (axis: number): boolean =>
          here.low[axis]! <= there.high[axis]! &&
          there.low[axis]! <= here.high[axis]!,
      );
      const crossing: boolean =
        overlap &&
        (AutoMovieGeometryMeshCrossingQuery.measure(here.mesh, there.mesh)
          .length > 0 ||
          AutoMovieGeometryMeshCrossingQuery.measure(there.mesh, here.mesh)
            .length > 0);
      const gap: number = crossing
        ? 0
        : measureMeshGap(here.surface, there.surface);
      const inside: number = share(here, there);
      const otherInside: number = share(there, here);
      contacts.push({
        part: here.id,
        other: there.id,
        gap,
        inside,
        otherInside,
        relation: crossing
          ? "crossing"
          : inside === 1 || otherInside === 1
            ? "contained"
            : gap <= contact
              ? "touching"
              : "apart",
      });
    }
  return contacts;
}
