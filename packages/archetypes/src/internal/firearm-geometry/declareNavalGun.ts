import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";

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
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { carriage, tube, trunnion, vent, elevation, depression } =
    CANNON_PIECES_SIZES;
  const wood: string = "#6b5a3e";
  const length: Quantity = dim("length");
  const outer: Quantity = scaled(0.5 * tube, dim("bore"));
  const fore: Quantity = scaled(0.5, dim("frontWheelDiameter"));
  const hind: Quantity = scaled(0.5, dim("wheelDiameter"));
  // The carriage clears its taller trucks.
  const bed: Quantity = { operator: "max", left: fore, right: hind };
  const muzzle: Quantity = scaled(0.5, length);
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
      {
        id: "tube",
        color: "#3f4246",
        shape: {
          type: "strut",
          radius: outer,
          from: {
            part: "carriage",
            align: { y: "max" },
            offset: { z: scaled(-1, muzzle) },
          },
          to: {
            part: "carriage",
            align: { y: "max" },
            offset: { z: muzzle },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: bed } },
        child: { part: "carriage", align: { y: "min" } },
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
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          carries: [truck.id],
          rides: "recoil",
          // Rolls back without slipping: one turn for each circumference.
          follows: {
            type: "ratio",
            id: "recoil",
            ratio: {
              operator: "/",
              left: -360 / Math.PI,
              right: dim(truck.diameter),
            },
          },
        }),
      ),
      {
        id: "elevation",
        kind: "hinge",
        at: {
          part: "tube",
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
