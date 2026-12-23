import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rectangleOutline } from "../device-parts/rectangleOutline";

type Dimension = AutoMovieArchetypeSwitch.Dimension;

/** What a switch's plate adds to its model. */
export interface ISwitchPlate {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  connection: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >;
}

/**
 * A plate flat on the wall at the control's height, open where the face goes
 * into it and as wide round that opening as its margin.
 */
export function declareSwitchPlate(
  opening: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelOutlinePoint,
    Dimension
  >[],
): ISwitchPlate {
  const beside = scaled(2, quantity<Dimension>("margin"));
  return {
    part: extrudedPart<Dimension>(
      "plate",
      rectangleOutline(
        sum(quantity<Dimension>("width"), beside),
        sum(quantity<Dimension>("size"), beside),
      ),
      quantity<Dimension>("plateDepth"),
      "#e9e6df",
      [opening],
    ),
    connection: {
      parent: { part: null, offset: { y: quantity<Dimension>("height") } },
      child: { part: "plate", align: { z: "min" } },
    },
  };
}
