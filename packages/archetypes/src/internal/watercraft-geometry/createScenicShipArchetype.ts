import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { ShipFittings } from "./ShipFittings";
import { declareShipHelm } from "./declareShipHelm";
import { declareShipHouse } from "./declareShipHouse";
import { declareShipHull } from "./declareShipHull";
import { declareShipOars } from "./declareShipOars";
import { declareShipSails } from "./declareShipSails";
import { drawScenicShip } from "./drawScenicShip";

type Affordance = AutoMovieArchetypeScenicShip.Affordance;
type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const NAMES: Readonly<Record<AutoMovieArchetypeScenicShip.Kind, string>> = {
  oared: "oared ship",
  squareSail: "square-rigged ship",
  wheelhouse: "wheelhouse vessel",
};

/** A fictional ship for people on deck, rowed, sailed or powered. */
export function createScenicShipArchetype(
  params: AutoMovieArchetypeScenicShip.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind } = params;
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const benches: number = params.benches ?? 4;
  const oars = kind === "oared" ? declareShipOars(benches) : undefined;
  const fittings: readonly ShipFittings[] = [
    ...(oars === undefined ? [] : [oars]),
    ...(kind === "squareSail" ? [declareShipSails(params)] : []),
    ...(kind === "wheelhouse" ? [declareShipHouse()] : []),
    declareShipHelm(kind === "oared"),
  ];
  const hull = declareShipHull(
    kind === "wheelhouse" ? "#344d62" : "#634b37",
    oars?.posts,
  );
  const deck: Expr = own("freeboard");
  // Inboard of the port rail; a rowed ship's passage runs down its middle.
  const beside: Expr = difference<Dimension>(
    scaled<Dimension>(0.5, difference<Dimension>(own("beam"), own("walkway"))),
    scaled<Dimension>(2, own("railRadius")),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicShip",
    name: NAMES[kind],
    draw: drawScenicShip(params, benches, seed),
    // Afloat along its waterline; only the oared ship has rowers.
    runningGear: {
      type: "hull",
      samples: [
        { x: 0, y: 0, z: scaled<Dimension>(0.5, own("length")) },
        { x: 0, y: 0, z: scaled<Dimension>(-0.5, own("length")) },
        { x: scaled<Dimension>(0.5, own("waterline")), y: 0, z: 0 },
        { x: scaled<Dimension>(-0.5, own("waterline")), y: 0, z: 0 },
      ],
      ...(oars === undefined ? {} : { rowers: oars.rowers }),
    },
    parts: [...hull.parts, ...fittings.flatMap(({ parts }) => parts)],
    connections: fittings.flatMap(({ connections }) => connections ?? []),
    repeats: [...hull.repeats, ...fittings.flatMap(({ repeats }) => repeats ?? [])],
    joints: fittings.flatMap(({ joints }) => joints ?? []),
    relations: [
      {
        type: "apart",
        things: ["rudder-blade", "rudder-stock"],
        from: ["hull-bottom", "hull-topsides"],
      },
    ],
    sites: touching([
      {
        id: "deck",
        kind: "surface",
        at: { part: null, offset: { x: kind === "oared" ? 0 : beside, y: deck } },
        width: own("walkway"),
        depth: own("straight"),
      },
      {
        id: "boarding",
        kind: "surface",
        at: {
          part: null,
          offset: { x: beside, y: deck },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: difference<Dimension>(own("gate"), scaled<Dimension>(2, own("railRadius"))),
        depth: own("walkway"),
      },
      {
        id: "aftDeck",
        kind: "surface",
        at: { part: null, offset: { y: deck, z: scaled<Dimension>(-0.24, own("length")) } },
        width: scaled<Dimension>(0.38, own("beam")),
        depth: scaled<Dimension>(0.07, own("length")),
      },
      ...fittings.flatMap(({ sites }) => sites ?? []),
    ]),
    physics: { mass: own("mass"), material: kind === "wheelhouse" ? "steel" : "wood" },
  };
}
