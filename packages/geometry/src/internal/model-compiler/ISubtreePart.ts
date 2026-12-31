import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePartLeaf,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

/** A bound drawing and its physical cells in the owning link's coordinates. */
export interface ISubtreePart {
  readonly lawForm?: IModelForm;
  readonly stem?: IModelForm["stem"];
  readonly lawShape?: IAutoMoviePartLeaf.Shape;
  readonly id: string;
  readonly name: string;
  readonly link: string;
  readonly frameInLink: IAutoMovieTransform;
  readonly geometry: IAutoMovieModelPart["geometry"];
  /** How it is drawn, by the id of one of the model's materials. */
  readonly material: string | null;
  /** The matter that it touches with. */
  readonly surface: string | null;
  readonly cell: IAutoMovieCompiledModel.ICell | null;
  readonly solids: readonly IAutoMoviePhysicalShape[];
  readonly drawnOnly: boolean;
  readonly weightless?: boolean;
  readonly occurrence: readonly string[];
  readonly featureIndex: number;
  /** Omitted for the whole part. The cell index alone cannot distinguish feature zero. */
  readonly feature?: string | number;
  readonly sourcePath: readonly (string | number)[];
  readonly faceGroups?: readonly IModelForm.IFaceGroup[];
}
