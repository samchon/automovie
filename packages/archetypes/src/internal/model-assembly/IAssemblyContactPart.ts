import type {
  IAutoMovieGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/** A named occurrence with its exact local shape generation and live rigid pose. */
export interface IAssemblyContactPart {
  readonly id: string;
  readonly geometry: IAutoMovieGeometry;
  readonly cell: AutoMovieArchetypeConvexCell.ICell | undefined;
  readonly generation: object;
  readonly proxy: boolean;
  readonly pose: IAutoMovieRigidTransform;
}
