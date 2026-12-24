import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IShipForm } from "./IShipForm";
import { SCENIC_SHIP_COLORS } from "./SCENIC_SHIP_COLORS";
import { SCENIC_SHIP_FORMS } from "./SCENIC_SHIP_FORMS";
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

/** What a hull of each material looks like. */
const PAINT: Readonly<Record<IShipForm["built"], string>> = { wood: "#634b37", steel: "#344d62" };

/** A fictional ship for people on deck, rowed, sailed or powered. */
export function createScenicShipArchetype(
  params: AutoMovieArchetypeScenicShip.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { name, form } =
    params.kind === "own"
      ? { name: params.name ?? "ship", form: params.form }
      : SCENIC_SHIP_FORMS[params.kind];
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const benches: number = params.benches ?? 4;
  const colors = {
    ...SCENIC_SHIP_COLORS,
    hull: PAINT[form.built],
    ...params.colors,
  };
  const oars = form.oars ? declareShipOars(benches, colors) : undefined;
  const fittings: readonly ShipFittings[] = [
    ...(oars === undefined ? [] : [oars]),
    ...(form.sails ? [declareShipSails(params, colors)] : []),
    ...(form.helm === "house" ? [declareShipHouse(colors)] : []),
    declareShipHelm(form.helm === "oar", colors),
  ];
  const hull = declareShipHull(colors, oars?.posts);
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
    name,
    draw: drawScenicShip(params, form, benches, seed),
    // Afloat along its waterline, with its rowers if it has any.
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
        id: "top",
        at: { part: null, offset: { x: form.oars ? 0 : beside, y: deck } },
        width: own("walkway"),
        depth: own("straight"),
      },
      {
        id: "boarding",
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
        at: { part: null, offset: { y: deck, z: scaled<Dimension>(-0.24, own("length")) } },
        width: scaled<Dimension>(0.38, own("beam")),
        depth: scaled<Dimension>(0.07, own("length")),
      },
      ...fittings.flatMap(({ sites }) => sites ?? []),
    ]),
    physics: { mass: own("mass"), material: form.built },
  };
}
