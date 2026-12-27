import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { revolverCylinder } from "./revolverCylinder";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

/** The cylinder of a revolver with its open chambers and a flute between every two of them. */
export function drawRevolver(
  build: AutoMovieArchetypeHandgun.IBuild,
): readonly Drawing[] {
  return [{ part: "cylinder", form: revolverCylinder(build, "z") }];
}
