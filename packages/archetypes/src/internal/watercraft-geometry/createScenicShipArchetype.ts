import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { withCountLimits } from "../authored-measures/withCountLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { shipDress } from "../vehicle-detail/shipDress";
import { SCENIC_SHIP_BUILD } from "./SCENIC_SHIP_BUILD";
import { SCENIC_SHIP_COLORS } from "./SCENIC_SHIP_COLORS";
import { SCENIC_SHIP_FORMS } from "./SCENIC_SHIP_FORMS";
import { SCENIC_SHIP_HULL_COLORS } from "./SCENIC_SHIP_HULL_COLORS";
import type { ShipFittings } from "./ShipFittings";
import { declareShipHelm } from "./declareShipHelm";
import { declareShipHouse } from "./declareShipHouse";
import { declareShipHull } from "./declareShipHull";
import { declareShipOars } from "./declareShipOars";
import { declareShipSails } from "./declareShipSails";
import { drawScenicShip } from "./drawScenicShip";

/** A fictional ship for people on deck, rowed, sailed or powered. */
export function createScenicShipArchetype(
  { detail, ...params }: AutoMovieArchetypeScenicShip.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { name, form } =
    params.kind === "own"
      ? { name: params.name ?? "ship", form: params.form }
      : SCENIC_SHIP_FORMS[params.kind];
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const benches = params.benches ?? 4;
  const build = { ...SCENIC_SHIP_BUILD, ...params.build };
  const colors = {
    ...SCENIC_SHIP_COLORS,
    hull: SCENIC_SHIP_HULL_COLORS[form.built],
    ...params.colors,
  };
  const oars = form.oars ? declareShipOars(benches, colors, build) : undefined;
  const fittings: readonly ShipFittings[] = [
    ...(oars === undefined ? [] : [oars]),
    ...(form.sails ? [declareShipSails({ ...params, detail }, colors, build)] : []),
    ...(form.helm === "house" ? [declareShipHouse(colors)] : []),
    declareShipHelm(form.helm === "oar", colors, build),
  ];
  const hull = declareShipHull(colors, oars?.posts, form.built);
  const deck: Expr = own("freeboard");
  // Inboard of the port rail; a rowed ship's passage runs down its middle.
  const beside: Expr = difference<Dimension>(
    scaled<Dimension>(0.5, difference<Dimension>(own("beam"), own("walkway"))),
    scaled<Dimension>(2, own("railRadius")),
  );
  return dressModel<Affordance, Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "scenicShip",
    name,
    draw: withCountLimits(drawScenicShip(params, form, benches, build, seed), [
      ...(form.helm === "oar" ? [] : [
        ["spokes", build.helm.spokes, 3, "Three spokes hold a rim round its hub."] as const,
      ]),
    ]),
    groups: fittings.flatMap(({ groups }) => groups ?? []),
    parts: [...hull.parts, ...fittings.flatMap(({ parts }) => parts)],
    fits: [...hull.fits, ...fittings.flatMap(({ fits }) => fits ?? [])],
    connections: fittings.flatMap(({ connections }) => connections ?? []),
    repeats: [...hull.repeats, ...fittings.flatMap(({ repeats }) => repeats ?? [])],
    joints: fittings.flatMap(({ joints }) => joints ?? []),
    rig: {
      couplings: fittings.flatMap(({ couplings }) => couplings ?? []),
      symmetries: sidesAlike([], "x", [
        { of: "rudder" }, ...(form.helm === "oar" ? [] : [{ of: "helmWheel" }]),
      ]),
    },
    relations: [
      {
        type: "apart",
        things: ["rudder-blade", "rudder-stock"],
        from: ["hull-bottom", "hull-topsides"],
      },
      // They come nearest at the stern and the stem.
      {
        type: "apart",
        things: ["rail-starboard"],
        from: ["rail-port-aft", "rail-port-fore"],
      },
      ...fittings.flatMap(({ relations }) => relations ?? []),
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
        id: "aftTop",
        at: { part: null, offset: { y: deck, z: scaled<Dimension>(-1, scaled<Dimension>(build.aftDeck.behind, own("length"))) } },
        width: scaled<Dimension>(build.aftDeck.width, own("beam")),
        depth: scaled<Dimension>(build.aftDeck.depth, own("length")),
      },
      ...fittings.flatMap(({ sites }) => sites ?? []),
    ]),
    physics: { mass: own("mass"), material: form.built },
  }, detail, shipDress(build.helm.spokes), () => [
    ...hull.drawings(),
    ...fittings.flatMap(({ drawings }) => drawings?.() ?? []),
  ]);
}
type Affordance = AutoMovieArchetypeScenicShip.Affordance;
type Dimension = AutoMovieArchetypeScenicShip.Dimension;

type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
