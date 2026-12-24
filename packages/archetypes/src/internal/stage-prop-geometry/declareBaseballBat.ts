import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

/**
 * A wooden bat standing on its knob: the slender handle, a taper that widens
 * toward the barrel, and the barrel, which may narrow again to its tip.
 *
 * Both hands hold the handle from the top of the knob, one above the other, and
 * never reach the taper.
 */
export function declareBaseballBat(
  params: Pick<AutoMovieArchetypeBaseballBat.IParams, "id" | "location">,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBaseballBat.Affordance,
  Dimension
> {
  type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const length = quantity<Dimension>("length");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const thick = scaled(0.5, quantity<Dimension>("diameter"));
  const slim = scaled(0.5, handleDiameter);
  const knob = quantity<Dimension>("knobLength");
  const handle = quantity<Dimension>("handleLength");
  const barrelLength = quantity<Dimension>("barrelLength");
  const barrel = difference(length, barrelLength);
  const span = quantity<Dimension>("hands");
  // The two hands share the run, half each.
  const half = scaled(0.5, span);
  const round = (
    id: string,
    radius: Measure,
    from: Measure,
    to: Measure,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { y: from } },
      to: { part: null, offset: { y: to } },
    },
    color: WOOD,
  });
  const held = (
    id: "grip" | "primaryGrip" | "supportGrip",
    grip: "two-hand" | "power",
    at: Measure,
    length: Measure,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBaseballBat.Affordance>, Dimension> => ({
    id,
    kind: "handle",
    symmetry: "round",
    at: {
      part: "handle",
      align: { y: "min" },
      offset: { y: at },
      facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
    },
    grip,
    aperture: handleDiameter,
    length,
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "club",
    name: "baseball bat",
    draw,
    parts: [
      round("knob", scaled(0.5, quantity<Dimension>("knobDiameter")), 0, knob),
      round("handle", slim, knob, handle),
      {
        id: "taper",
        shape: {
          type: "tube",
          stations: [
            { y: handle, outer: slim },
            { y: barrel, outer: thick },
          ],
        },
        color: WOOD,
      },
      {
        id: "barrel",
        shape: {
          type: "tube",
          stations: [
            { y: barrel, outer: thick },
            {
              y: difference(length, quantity<Dimension>("tipLength")),
              outer: thick,
            },
            {
              y: length,
              outer: scaled(0.5, quantity<Dimension>("tipDiameter")),
            },
          ],
        },
        color: WOOD,
      },
    ],
    sites: touching([
      held("grip", "two-hand", half, span),
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
        at: {
          part: "barrel",
          align: { y: "max", z: "max" },
          offset: { y: scaled(-1, quantity<Dimension>("sweet")) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      held("primaryGrip", "power", scaled(0.75, span), half),
      held("supportGrip", "power", scaled(0.25, span), half),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}

type Dimension = AutoMovieArchetypeClub.Dimension;

/** The bat's colour. */
const WOOD: string = "#c9a36b";
