import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { declareBoredTube } from "./declareBoredTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * A naval gun on its carriage, whose four trucks stand on the deck, each at its
 * own height. The tube turns on its trunnions, a little behind its middle, and
 * the carriage runs back with it on recoil, its trucks rolling on the deck.
 */
export function declareNavalGun(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  own?: Partial<AutoMovieArchetypeCannon.INavalGunBuild>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { carriage, tube, bottom, trunnion, vent, elevation, depression } = {
    ...CANNON_PIECES_SIZES,
    ...own,
  };
  const wood: string = "#6b5a3e";
  const length: Quantity = dim("length");
  const outer: Quantity = scaled(0.5 * tube, dim("bore"));
  const fore: Quantity = scaled(0.5, dim("frontWheelDiameter"));
  const hind: Quantity = scaled(0.5, dim("wheelDiameter"));
  // The carriage clears its taller trucks.
  const bed: Quantity = { operator: "max", left: fore, right: hind };
  const trucks = [
    {
      id: "truck-fore-left",
      spin: "foreLeftSpin",
      side: 1,
      end: 1,
      radius: fore,
      diameter: "frontWheelDiameter",
    },
    {
      id: "truck-hind-left",
      spin: "hindLeftSpin",
      side: 1,
      end: -1,
      radius: hind,
      diameter: "wheelDiameter",
    },
    {
      id: "truck-fore-right",
      spin: "foreRightSpin",
      side: -1,
      end: 1,
      radius: fore,
      diameter: "frontWheelDiameter",
    },
    {
      id: "truck-hind-right",
      spin: "hindRightSpin",
      side: -1,
      end: -1,
      radius: hind,
      diameter: "wheelDiameter",
    },
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "navalGun",
    name: "navalGun",
    draw,
    parts: [
      {
        id: "carriage",
        color: wood,
        shape: {
          type: "box",
          width: carriage.width,
          height: carriage.height,
          depth: carriage.length,
        },
      },
      ...trucks.map(
        (
          truck,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => {
          // Each truck stands on the deck against the carriage's side.
          const axle = {
            y: truck.radius,
            z: 0.5 * truck.end * carriage.trucks * carriage.length,
          };
          const side: number = 0.5 * truck.side * carriage.width;
          return {
            id: truck.id,
            color: wood,
            shape: {
              type: "strut",
              radius: truck.radius,
              from: { part: null, offset: { x: side, ...axle } },
              to: {
                part: null,
                offset: {
                  x: sum(side, scaled(0.5 * truck.side, outer)),
                  ...axle,
                },
              },
            },
          };
        },
      ),
      declareBoredTube(
        "tube",
        "#3f4246",
        outer,
        dim("bore"),
        scaled(bottom, dim("bore")),
        length,
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: bed } },
        child: { part: "carriage", align: { y: "min" } },
      },
      {
        parent: {
          part: "carriage",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "tube", align: { y: "center" } },
      },
    ],
    joints: [
      {
        id: "recoil",
        kind: "slider",
        at: {
          part: "carriage",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: dim("recoil"),
        carries: ["carriage"],
        rides: null,
      },
      ...trucks.map(
        (
          truck,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelJoint<AutoMovieArchetypeCannon.Affordance>,
          Dimension
        > => ({
          id: truck.spin,
          kind: "crank",
          at: {
            part: truck.id,
            axes: "model",
            facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          carries: [truck.id],
          rides: "recoil",
          // Rolls back without slipping: its rim goes the way of the recoil.
          travel: { arc: dim("recoil"), radius: truck.radius },
          follows: { type: "stroke", id: "recoil" },
        }),
      ),
      {
        id: "elevation",
        kind: "hinge",
        at: {
          part: "tube",
          align: { y: "center" },
          axes: "model",
          offset: { z: scaled(-trunnion, length) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: elevation,
        reverse: depression,
        carries: ["tube"],
        rides: "recoil",
      },
    ],
    sites: [
      {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        depth: difference(length, scaled(bottom, dim("bore"))),
      },
      {
        id: "vent",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          axes: "model",
          offset: { y: outer, z: scaled(vent, length) },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
