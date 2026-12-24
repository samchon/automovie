import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";

/** What a switch's plate adds to its model. */
export interface ISwitchPlate {
  part: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    AutoMovieArchetypeSwitch.Dimension
  >;
  connection: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    AutoMovieArchetypeSwitch.Dimension
  >;
}
