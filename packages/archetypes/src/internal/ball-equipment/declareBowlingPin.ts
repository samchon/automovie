import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { BOWLING_PIN_COLORS } from "./BOWLING_PIN_COLORS";
import { BOWLING_PIN_PIECES } from "./BOWLING_PIN_PIECES";
import { bowlingPinStations } from "./bowlingPinStations";

type Dimension = AutoMovieArchetypeBowlingPin.Dimension;

/**
 * A turned wooden pin standing on its base, with two neck bands. The published
 * profile runs through base, belly, neck and head, so a pin of other sizes keeps
 * its curves between those four.
 */
export function declareBowlingPin(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeBowlingPin.ICreateParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBowlingPin.Affordance, Dimension> {
  const { stations, radius, middle } = bowlingPinStations<Dimension>({
    height: quantity("height"),
    baseDiameter: quantity("baseDiameter"),
    bellyHeight: quantity("bellyHeight"),
    bellyDiameter: quantity("bellyDiameter"),
    neckHeight: quantity("neckHeight"),
    neckDiameter: quantity("neckDiameter"),
    headDiameter: quantity("headDiameter"),
  });
  const colors = { ...BOWLING_PIN_COLORS, ...params.colors };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bowlingPin",
    name: "ten-pin bowling pin",
    draw,
    parts: [
      ...BOWLING_PIN_PIECES.map(
        (
          { id, from, to, paint },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
          id,
          color: colors[paint],
          shape: { type: "tube", stations: stations.slice(from, to) },
        }),
      ),
      {
        id: "crown",
        color: colors.body,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius },
            { y: radius, outer: radius, round: { radius } },
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: middle } },
        child: { part: "crown" },
      },
    ],
    sites: touching([
      { id: "rest", at: { part: null } },
      {
        id: "belly",
        at: { part: null, offset: { y: quantity<Dimension>("bellyHeight") } },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
