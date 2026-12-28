import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { SIEGE_ENGINE_FORMS } from "./SIEGE_ENGINE_FORMS";
import { siegeArmForm } from "./siegeArmForm";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

/**
 * The floored ground frame, the lashed arm, the windlass and the bars of a siege engine
 * whose lengths several parts give.
 */
export function drawSiegeEngine(boxed: boolean): readonly Drawing[] {
  return [
    { part: "base", form: SIEGE_ENGINE_FORMS.frame },
    {
      part: "arm",
      form: siegeArmForm<Dimension>({
        long: quantity<Dimension>("armLength"),
        short: quantity<Dimension>("shortArm"),
        butt: scaled(0.5, quantity<Dimension>("buttDiameter")),
        tip: scaled(0.5, quantity<Dimension>("tipDiameter")),
      }),
    },
    ...[
      "axle", ...(boxed ? ["counterweight-axle"] : []), "release-guide-1", "release-guide--1",
      "release-rail-left", "release-rail-right", "release-crossbar", "winch-shaft",
    ].map((part) => ({ part, form: ROUND_DRESSES.bar })),
    { part: "winch-drum", form: SIEGE_ENGINE_FORMS.drum },
    { part: "winch-crank", form: SIEGE_ENGINE_FORMS.crank },
    { part: "winch-grip", form: SIEGE_ENGINE_FORMS.handle },
  ];
}
