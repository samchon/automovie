import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeRelayBaton.Dimension;

/** Authored flat sectors round the tube. */
const SEGMENTS: number = 24;

/** A smooth round tube standing on its back end, open at both. */
export function declareRelayBaton(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeRelayBaton.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRelayBaton.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const outer = scaled(0.5, diameter);
  const inner = difference(outer, quantity<Dimension>("wall"));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "relayBaton",
    name: "relay baton",
    draw,
    parts: [
      {
        id: "tube",
        color: params.color ?? "#d4a017",
        shape: {
          type: "tube",
          segments: SEGMENTS,
          stations: [
            { y: 0, outer, inner },
            { y: length, outer, inner },
          ],
        },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tube",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: diameter,
        length,
      },
      {
        id: "front",
        kind: "surface",
        direction: "along",
        at: { part: "tube", align: { y: "max" } },
      },
      {
        id: "back",
        kind: "surface",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: params.material ?? "aluminium",
    },
  };
}
