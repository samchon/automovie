import type {
  IAutoMovieGeometry,
  IAutoMoviePartLeaf,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import type { IModelForm } from "../model-form/IModelForm";

/** Rest data available immediately before a subtree is mounted. */
export interface IPartLawTree {
  partLaws?: AutoMovieGeometryPartLaws.IScope[];
  readonly parts: readonly IPartLawTree.IPart[];
  readonly bodyGroups?: readonly IPartLawTree.IBody[];
  readonly sites: ReadonlyMap<string, IPartLawTree.IFrame>;
  readonly ports: ReadonlyMap<string, IPartLawTree.IFrame>;
  readonly occurrences: readonly IPartLawTree.IOccurrence[];
}

export namespace IPartLawTree {
  export interface IBody {
    readonly id: string;
    readonly link: string;
    readonly solids: readonly IAutoMoviePhysicalShape[];
  }

  export interface IPart extends IBody {
    readonly occurrence: readonly string[];
    readonly frameInLink: IAutoMovieTransform;
    readonly geometry: IAutoMovieGeometry;
    readonly lawForm?: IModelForm;
    readonly lawShape?: IAutoMoviePartLeaf.Shape;
    readonly feature?: string | number;
    readonly drawnOnly: boolean;
  }

  export interface IOccurrence {
    readonly path: readonly string[];
    readonly link: string;
    readonly frameInLink: IAutoMovieTransform;
  }

  export interface IFrame {
    readonly link: string;
    readonly frame: IAutoMovieTransform;
  }
}
