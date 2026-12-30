import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;

/** The common grip axis clears the bench by the thickest station's half thickness. */
export function shearGripHeight(
  grip: AutoMovieArchetypeGardenTool.IPruningShearsForm["grip"],
): IAutoMovieModelDeclaration.IBind<number, Dimension> {
  const half = scaled<Dimension>(0.5, quantity<Dimension>("handleThickness"));
  return grip.reduce<IAutoMovieModelDeclaration.IBind<number, Dimension>>(
    (height, { size }) => larger<Dimension>(height, scaled<Dimension>(size, half)), 0,
  );
}
