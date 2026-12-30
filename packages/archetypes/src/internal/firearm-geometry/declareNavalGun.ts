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
import { touching } from "../contact-surfaces/touching";
import { stroked } from "../rig-ties/stroked";
import { NAVAL_GUN_SIZES } from "../stage-mechanisms/NAVAL_GUN_SIZES";
import { declareBoredTube } from "./declareBoredTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * A naval gun on its carriage, whose four trucks stand on the deck, each at its
 * own height. The tube turns on its trunnions between the carriage's cheeks, and
 * the carriage runs back with it on recoil, its trucks rolling on the deck.
 */
export function declareNavalGun(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  colors: Readonly<Record<AutoMovieArchetypeCannon.Colored, string>>,
  own?: AutoMovieArchetypeCannon.IOwnBuild<"navalGun">,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const build = { ...NAVAL_GUN_SIZES, ...own };
  const { tube, muzzle, bottom, trunnion, vent, elevation, depression } = build;
  const carriage = { ...NAVAL_GUN_SIZES.carriage, ...own?.carriage };
  const { wood } = colors;
  const length: Quantity = dim("length");
  const times = scaled<Dimension>;
  const outer = times(times(0.5, tube), dim("bore"));
  // The trunnion begins halfway between the bore and the muzzle's outer wall.
  const seat = times(0.5, sum(times(0.5, dim("bore")), times(muzzle, outer)));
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
  // Half the carriage's width, out to its side and in to a cheek's inner face.
  const side = times(0.5, carriage.width);
  const clear = difference(side, carriage.cheek);
  const pinRadius = times(times(0.5, build.trunnionWidth), dim("bore"));
  const cheekCentre = difference(side, times(0.5, carriage.cheek));
  const trunnions = [
    { id: "trunnion-left", side: 1 },
    { id: "trunnion-right", side: -1 },
  ] as const;
  // On the trunnions' axis, so far from the middle.
  const seated = (x: Quantity) => ({
    part: "tube",
    align: { y: "center" },
    axes: "model",
    offset: { x, z: times(times(-1, trunnion), length) },
  }) as const;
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
        // Two cheeks and the floor between them, seen from ahead.
        shape: {
          type: "extrusion",
          outer: [
            { x: times(-1, side), y: 0 },
            { x: side, y: 0 },
            { x: side, y: carriage.height },
            { x: clear, y: carriage.height },
            { x: clear, y: carriage.floor },
            { x: times(-1, clear), y: carriage.floor },
            { x: times(-1, clear), y: carriage.height },
            { x: times(-1, side), y: carriage.height },
          ],
          depth: carriage.length,
        },
      },
      ...trunnions.map(
        (
          pin,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          // From inside the tube's wall, at its thinnest, to the cheek's middle.
          id: pin.id,
          color: colors.tube,
          shape: {
            type: "strut",
            radius: pinRadius,
            from: seated(times(pin.side, seat)),
            to: seated(times(pin.side, cheekCentre)),
          },
        }),
      ),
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
            z: times(truck.end, times(0.5, times(carriage.trucks, carriage.length))),
          };
          const beside = times(truck.side, side);
          return {
            id: truck.id,
            color: wood,
            shape: {
              type: "strut",
              radius: truck.radius,
              from: { part: null, offset: { x: beside, ...axle } },
              to: {
                part: null,
                offset: {
                  x: sum(beside, times(truck.side, times(build.truckWidth, outer))),
                  ...axle,
                },
              },
            },
          };
        },
      ),
      declareBoredTube(
        "tube",
        colors.tube,
        outer,
        dim("bore"),
        scaled(bottom, dim("bore")),
        length,
        scaled(muzzle, outer),
      ),
    ],
    fits: [
      {
        parts: ["tube", "trunnion-left", "trunnion-right"],
        depth: {
          operator: "max",
          left: difference(outer, seat),
          right: pinRadius,
        },
      },
      {
        parts: ["carriage", "trunnion-left", "trunnion-right"],
        depth: pinRadius,
      },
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
          kind: "hinge",
          endless: true,
          at: {
            part: truck.id,
            axes: "model",
            facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          rollingRadius: truck.radius,
          carries: [truck.id],
          rides: "recoil",
          // Rolls back without slipping: its rim goes the way of the recoil.
          travel: { arc: dim("recoil"), radius: truck.radius },
        }),
      ),
      {
        id: "elevation",
        kind: "hinge",
        at: {
          ...seated(0),
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: elevation,
        reverse: depression,
        carries: ["tube", "trunnion-left", "trunnion-right"],
        rides: "recoil",
      },
    ],
    // It clears both cheeks and the floor from its lowest to its highest.
    relations: [{ type: "apart", things: ["tube"], from: ["carriage"] }],
    sites: touching([
      {
        id: "mouth",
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
        at: {
          part: "tube",
          align: { y: "min" },
          axes: "model",
          offset: { y: outer, z: scaled(vent, length) },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
    ]),
    rig: { couplings: trucks.map(({ spin }) => stroked<Dimension>(spin, "recoil")) },
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
