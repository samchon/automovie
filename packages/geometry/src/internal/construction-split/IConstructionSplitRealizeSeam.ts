import type {
  IAutoMovieConstructionSplitSeam,
} from "../../geometry/construction/IAutoMovieConstructionSplitSeam";


export interface IConstructionSplitRealizeSeam {
  curve: IAutoMovieConstructionSplitSeam.ISeam;
  corner: number;
}
