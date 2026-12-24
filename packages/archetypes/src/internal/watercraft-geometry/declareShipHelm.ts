import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareSpokedWheel } from "../vehicle-structures/declareSpokedWheel";
import type { ShipFittings } from "./ShipFittings";

type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Authored length of the wheel's hub along its axle, metres. */
const HUB: number = 0.08;

/** Authored radius of the wheel's axle, metres. */
const AXLE: number = 0.012;

/** Authored gap between the hull and the rudder's stock, metres. */
const GAP: number = 0.04;

type Colors = Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>;

/** The finishes of the helm's wood and iron. */
const finishesOf = ({ helm, metal }: Colors) =>
  ({
    wood: { color: helm, surface: "wood" },
    iron: { color: metal, surface: "steel" },
  }) as const;

/**
 * What turns a ship: a wheel on a pedestal whose turn the rudder astern follows,
 * or a steering oar over the starboard quarter, turned by its
 * tiller.
 */
export function declareShipHelm(oared: boolean, colors: Colors): ShipFittings {
  return oared ? steeringOar(colors) : wheelAndRudder(colors);
}

const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);

/** The helm's standing area, facing ahead. */
function stand(x: Expr): NonNullable<ShipFittings["sites"]>[number] {
  return {
    id: "helm",
    at: { part: null, offset: { x, y: own("freeboard"), z: own("helmAt") } },
    width: 0.85,
    depth: 0.75,
  };
}

function wheelAndRudder(colors: Colors): ShipFittings {
  const { wood, iron } = finishesOf(colors);
  const deck: Expr = own("freeboard");
  const hub: Expr = sum<Dimension>(deck, own("helmHeight"));
  const stock: Expr = own("rudderStock");
  const behind: Expr = scaled<Dimension>(-0.5, own("length"));
  const axis: Expr = difference<Dimension>(behind, sum<Dimension>(stock, GAP));
  const below: Expr = scaled<Dimension>(-1, own("draft"));
  const face: Expr = difference<Dimension>(
    sum<Dimension>(own("helmAt"), own("helmAhead")),
    scaled<Dimension>(0.5, own("pedestalDepth")),
  );
  // The wheel's middle just aft of the pedestal, its axle toward the helmsman.
  const middle = {
    part: null,
    offset: { y: hub, z: difference<Dimension>(face, HUB / 2) },
    facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
  } as const;
  const boxes = declareBoxes<Dimension>([
    {
      id: "helm-pedestal",
      size: [
        own("pedestalWidth"),
        sum<Dimension>(own("helmHeight"), 0.1),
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
    build: {
      width: 0.03,
      tyre: 0.02,
      rim: 0.02,
      hub: 0.05,
      hubLength: HUB,
      axle: AXLE,
      spoke: 0.012,
      spokes: 8,
    },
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
          radius: AXLE,
          from: { part: null, offset: { y: hub, z: face } },
          to: { part: null, offset: { y: hub, z: difference<Dimension>(face, HUB) } },
          ...iron,
        },
        {
          id: "rudder-stock",
          radius: stock,
          from: { part: null, offset: { y: below, z: axis } },
          to: { part: null, offset: { y: scaled<Dimension>(0.5, deck), z: axis } },
          ...iron,
        },
        // Two arms hold the stock to the stern.
        ...([-0.8, -0.2] as const).map((share, k) => ({
          id: `rudder-arm-${k}`,
          radius: 0.02,
          from: { part: null, offset: { y: scaled<Dimension>(share, own("draft")), z: behind } },
          to: {
            part: null,
            offset: {
              y: scaled<Dimension>(share, own("draft")),
              z: difference<Dimension>(behind, GAP),
            },
          },
          ...iron,
        })),
      ]),
    ],
    connections: [...boxes.connections, ...wheel.connections],
    repeats: wheel.repeats,
    joints: touching([
      {
        // Counterclockwise for the helmsman, toward port.
        id: "helmWheel",
        kind: "wheel",
        at: middle,
        travel: own("wheelTurn"),
        carries: wheel.moving,
        rides: null,
        grip: "power",
        aperture: 0.03,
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
        follows: { type: "stroke", id: "helmWheel" },
        carries: ["rudder-blade", "rudder-stock"],
        rides: null,
      },
    ]),
    sites: [stand(0)],
  };
}

function steeringOar(colors: Colors): ShipFittings {
  const { wood, iron } = finishesOf(colors);
  const deck: Expr = own("freeboard");
  const side: Expr = scaled<Dimension>(0.5, own("beam"));
  const stock: Expr = own("rudderStock");
  const z: Expr = sum<Dimension>(own("helmAt"), own("helmAhead"));
  const reach: Expr = sum<Dimension>(side, sum<Dimension>(stock, 0.01));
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
      size: [own("rudderThickness"), scaled<Dimension>(0.85, own("draft")), own("rudderLength")],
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
          radius: 0.02,
          from: place(scaled<Dimension>(-0.5, own("waterline")), scaled<Dimension>(0.25, deck)),
          to: place(surface, scaled<Dimension>(0.25, deck)),
          ...iron,
        },
        {
          id: "rudder-arm-1",
          radius: 0.02,
          from: place(
            sum<Dimension>(scaled<Dimension>(-1, side), 0.05),
            difference<Dimension>(deck, 0.05),
          ),
          to: place(surface, difference<Dimension>(deck, 0.05)),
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
    sites: [
      stand(difference<Dimension>(end, scaled<Dimension>(0.5, own("gripLength")))),
      {
        id: "tiller",
        symmetry: "round",
        at: {
          part: "tiller-grip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: own("tillerDiameter"),
        length: own("gripLength"),
      },
    ],
  };
}
