import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { stroked } from "../rig-ties/stroked";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareSpokedWheel } from "../vehicle-structures/declareSpokedWheel";
import type { ShipFittings } from "./ShipFittings";

/**
 * What turns a ship: a wheel on a pedestal whose turn the rudder astern follows,
 * or a steering oar over the starboard quarter, turned by its
 * tiller.
 */
export function declareShipHelm(
  oared: boolean,
  colors: Colors,
  build: Build,
): ShipFittings {
  return oared ? steeringOar(colors, build) : wheelAndRudder(colors, build);
}
type Dimension = AutoMovieArchetypeScenicShip.Dimension;

type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Build = AutoMovieArchetypeScenicShip.IBuild;

type Colors = Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>;

/** The finishes of the helm's wood and iron. */
const finishesOf = ({ helm, metal }: Colors) =>
  ({
    wood: { color: helm, surface: "wood" },
    iron: { color: metal, surface: "steel" },
  }) as const;

const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);

/** The helm's standing area, facing ahead. */
function stand(
  x: Expr,
  area: Build["stand"],
): NonNullable<ShipFittings["sites"]>[number] {
  return {
    id: "helm",
    at: { part: null, offset: { x, y: own("freeboard"), z: own("helmAt") } },
    width: area.width,
    depth: area.depth,
  };
}

function wheelAndRudder(colors: Colors, build: Build): ShipFittings {
  const { helm, rudder } = build;
  const { wood, iron } = finishesOf(colors);
  const deck: Expr = own("freeboard");
  const hub: Expr = sum<Dimension>(deck, own("helmHeight"));
  const stock: Expr = own("rudderStock");
  const behind: Expr = scaled<Dimension>(-0.5, own("length"));
  const axis: Expr = difference<Dimension>(
    behind,
    sum<Dimension>(stock, rudder.gap),
  );
  const below: Expr = scaled<Dimension>(-1, own("draft"));
  const face: Expr = difference<Dimension>(
    sum<Dimension>(own("helmAt"), own("helmAhead")),
    scaled<Dimension>(0.5, own("pedestalDepth")),
  );
  // The wheel's middle just aft of the pedestal, its axle toward the helmsman.
  const middle = {
    part: null,
    offset: { y: hub, z: difference<Dimension>(face, scaled<never>(0.5, helm.hubLength)) },
    facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
  } as const;
  const boxes = declareBoxes<Dimension>([
    {
      id: "helm-pedestal",
      size: [
        own("pedestalWidth"),
        sum<Dimension>(own("helmHeight"), build.pedestalRise),
        own("pedestalDepth"),
      ],
      on: {
        part: null,
        offset: { y: deck, z: sum<Dimension>(own("helmAt"), own("helmAhead")) },
      },
      by: { y: "min" },
      ...wood,
    },
    {
      id: "rudder-blade",
      size: [own("rudderThickness"), own("draft"), own("rudderLength")],
      on: { part: null, offset: { y: below, z: axis } },
      by: { y: "min", z: "max" },
      ...wood,
    },
  ]);
  const wheel = declareSpokedWheel<Dimension>({
    id: "helm-rim",
    names: { hub: "helm-hub", spoke: "helm-spoke" },
    at: middle,
    radius: scaled<Dimension>(0.5, own("helmWheel")),
    build: helm,
    finish: {
      tyre: { ...wood, density: MATERIAL_DENSITIES.oak },
      rim: { color: wood.color, density: MATERIAL_DENSITIES.oak },
      spoke: { color: wood.color, density: MATERIAL_DENSITIES.oak },
    },
  });
  return {
    parts: [
      ...boxes.parts,
      ...wheel.parts,
      ...declareBars<Dimension>([
        {
          id: "helm-axle",
          radius: helm.axle,
          from: { part: null, offset: { y: hub, z: face } },
          to: { part: null, offset: { y: hub, z: difference<Dimension>(face, helm.hubLength) } },
          ...iron,
        },
        {
          id: "rudder-stock",
          radius: stock,
          from: { part: null, offset: { y: below, z: axis } },
          to: { part: null, offset: { y: scaled<Dimension>(0.5, deck), z: axis } },
          ...iron,
        },
        // The arms hold the stock to the stern.
        ...rudder.arms.map((depth, k) => ({
          id: `rudder-arm-${k}`,
          radius: rudder.arm,
          from: { part: null, offset: { y: scaled<Dimension>(scaled<never>(-1, depth), own("draft")), z: behind } },
          to: {
            part: null,
            offset: {
              y: scaled<Dimension>(scaled<never>(-1, depth), own("draft")),
              z: difference<Dimension>(behind, rudder.gap),
            },
          },
          ...iron,
        })),
      ]),
    ],
    fits: [
      ...wheel.fits,
      // The blade hangs from the middle of its stock.
      { parts: ["rudder-blade", "rudder-stock"], depth: stock },
    ],
    connections: [...boxes.connections, ...wheel.connections],
    repeats: wheel.repeats,
    joints: touching([
      {
        // Counterclockwise for the helmsman, toward port.
        id: "helmWheel",
        kind: "hinge",
        label: "wheel",
        at: middle,
        travel: own("wheelTurn"),
        reverse: own("wheelTurn"),
        carries: wheel.moving,
        rides: null,
        aperture: helm.width,
        radius: scaled<Dimension>(0.5, own("helmWheel")),
      },
      {
        // Its trailing edge goes toward port with the wheel.
        id: "rudder",
        kind: "hinge",
        at: {
          part: null,
          offset: { z: axis },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: own("rudderTurn"),
        reverse: own("rudderTurn"),
        carries: ["rudder-blade", "rudder-stock"],
        rides: null,
      },
    ]),
    couplings: [stroked<Dimension>("rudder", "helmWheel")],
    relations: [
      { type: "apart", things: ["helm-rim"], from: ["hull-topsides"] },
    ],
    sites: [stand(0, build.stand)],
  };
}

function steeringOar(
  colors: Colors,
  { steeringOar: oar, rudder, stand: area }: Build,
): ShipFittings {
  const { wood, iron } = finishesOf(colors);
  const deck: Expr = own("freeboard");
  const side: Expr = scaled<Dimension>(0.5, own("beam"));
  const stock: Expr = own("rudderStock");
  const z: Expr = sum<Dimension>(own("helmAt"), own("helmAhead"));
  const reach: Expr = sum<Dimension>(side, sum<Dimension>(stock, oar.gap));
  const axis: Expr = scaled<Dimension>(-1, reach);
  const end: Expr = sum<Dimension>(axis, own("tiller"));
  const grip: Expr = difference<Dimension>(end, own("gripLength"));
  const top: Expr = sum<Dimension>(deck, own("helmHeight"));
  const below: Expr = scaled<Dimension>(-1, own("draft"));
  const place = (x: Expr, y: Expr) => ({ part: null, offset: { x, y, z } });
  const surface: Expr = sum<Dimension>(axis, stock);
  const blade = declareBoxes<Dimension>([
    {
      // Under water, on the stock's aft side.
      id: "rudder-blade",
      size: [own("rudderThickness"), scaled<Dimension>(oar.blade, own("draft")), own("rudderLength")],
      on: { part: null, offset: { x: axis, y: below, z } },
      by: { y: "min", z: "max" },
      ...wood,
    },
  ]);
  return {
    parts: [
      ...blade.parts,
      ...declareBars<Dimension>([
        { id: "rudder-stock", radius: stock, from: place(axis, below), to: place(axis, top), ...wood },
        // Two arms hold the stock off the ship's side.
        {
          id: "rudder-arm-0",
          radius: rudder.arm,
          from: place(scaled<Dimension>(-0.5, own("waterline")), scaled<Dimension>(oar.lowerArm, deck)),
          to: place(surface, scaled<Dimension>(oar.lowerArm, deck)),
          ...iron,
        },
        {
          id: "rudder-arm-1",
          radius: rudder.arm,
          from: place(
            sum<Dimension>(scaled<Dimension>(-1, side), oar.upperArm),
            difference<Dimension>(deck, oar.upperArm),
          ),
          to: place(surface, difference<Dimension>(deck, oar.upperArm)),
          ...iron,
        },
        {
          id: "tiller-bar",
          radius: scaled<Dimension>(0.5, own("tillerDiameter")),
          from: place(axis, difference<Dimension>(top, stock)),
          to: place(grip, difference<Dimension>(top, stock)),
          ...wood,
        },
        {
          id: "tiller-grip",
          radius: scaled<Dimension>(0.5, own("tillerDiameter")),
          from: place(grip, difference<Dimension>(top, stock)),
          to: place(end, difference<Dimension>(top, stock)),
          ...wood,
        },
      ]),
    ],
    fits: [
      // The blade and the tiller are let into the stock, and both arms into the ship's side.
      { parts: ["rudder-blade", "rudder-stock", "tiller-bar"], depth: stock },
      {
        parts: ["hull-topsides", "rudder-arm-0"],
        depth: sum<Dimension>(
          scaled<Dimension>(scaled<never>(0.5, oar.lowerArm), difference<Dimension>(own("beam"), own("waterline"))),
          rudder.arm,
        ),
      },
      { parts: ["hull-topsides", "rudder-arm-1"], depth: oar.upperArm },
    ],
    connections: blade.connections,
    joints: [
      {
        id: "rudder",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: axis, z },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: own("rudderTurn"),
        reverse: own("rudderTurn"),
        carries: ["rudder-blade", "rudder-stock", "tiller-bar", "tiller-grip"],
        rides: null,
      },
    ],
    relations: [
      {
        type: "apart",
        things: ["tiller-bar", "tiller-grip"],
        from: ["rail-starboard", "rail-port-aft", "rail-port-fore"],
      },
    ],
    sites: [
      stand(difference<Dimension>(end, scaled<Dimension>(0.5, own("gripLength"))), area),
      {
        id: "tiller",
        symmetry: "round",
        at: {
          part: "tiller-grip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        aperture: own("tillerDiameter"),
        length: own("gripLength"),
      },
    ],
  };
}
