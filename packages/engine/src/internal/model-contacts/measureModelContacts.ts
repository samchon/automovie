import type {
  IAutoMovieMeasureModelContacts,
  IAutoMovieModel,
  IAutoMovieModelContact,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieEngineMeshCrossingQuery } from "../../geometry/AutoMovieEngineMeshCrossingQuery";
import { AutoMovieEngineModel } from "../../model/AutoMovieEngineModel";
import { measureMeshGap } from "../mesh-separation/measureMeshGap";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { share } from "./share";
import { surveyed } from "./surveyed";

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
    AutoMovieEngineModel.partMatrices(model);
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
        (AutoMovieEngineMeshCrossingQuery.measure(here.mesh, there.mesh)
          .length > 0 ||
          AutoMovieEngineMeshCrossingQuery.measure(there.mesh, here.mesh)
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
