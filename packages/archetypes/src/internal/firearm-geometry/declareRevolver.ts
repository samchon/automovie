import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_ACTIONS_CHAMBERS } from "../stage-mechanisms/HANDGUN_ACTIONS_CHAMBERS";
import { HANDGUN_ACTIONS_ESTIMATES } from "../stage-mechanisms/HANDGUN_ACTIONS_ESTIMATES";
import { HANDGUN_ACTIONS_HAMMER } from "../stage-mechanisms/HANDGUN_ACTIONS_HAMMER";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A revolver: the frame over the grip, as wide as the cylinder it holds, the
 * hammer at its rear and the barrel ahead of the cylinder.
 *
 * The cylinder turns one chamber as the hammer reaches full cock. Each chamber
 * is a socket on the cylinder's rear face, loaded through the gate, which
 * swings out on the right.
 */
export function declareRevolver(
  location: IAutoMovieCompilerLocation,
  rounds: number,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const e: typeof HANDGUN_ACTIONS_ESTIMATES = HANDGUN_ACTIONS_ESTIMATES;
  const color: string = "#2c2f33";
  const height: Quantity = { dimension: "height" };
  const width: Quantity = { dimension: "width" };
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const bore: Quantity = { operator: "-", left: height, right: e.bore };
  const muzzle: Quantity = { operator: "-", left: length, right: e.tip };
  const breech: Quantity = { operator: "-", left: muzzle, right: barrel };
  const back: Quantity = { operator: "-", left: breech, right: e.cylinder };
  /** The cylinder's turn after `chambers` chambers, degrees. */
  const turned = (chambers: number): number =>
    (360 * chambers) / HANDGUN_ACTIONS_CHAMBERS;
  // The spur's read travel along its arc about the pivot.
  const cocked: number =
    HANDGUN_ACTIONS_HAMMER.full / (e.spur * AutoMovieArchetypeUnits.DEGREE);
  const hold = declareHandgunHold(
    { operator: "-", left: bore, right: e.bore },
    color,
  );
  return {
    type: "model",
    location,
    id: id ?? "revolver",
    name: HANDGUN_NAMES.revolver,
    draw,
    parts: [
      ...hold.parts,
      {
        id: "frame",
        color,
        shape: { type: "box", width, height: e.frame, depth: back },
      },
      {
        id: "cylinder",
        color,
        shape: {
          type: "strut",
          radius: { operator: "*", left: width, right: 0.5 },
          from: {
            part: "frame",
            align: { z: "max" },
            offset: { y: -e.chamber },
          },
          to: {
            part: "frame",
            align: { z: "max" },
            offset: { y: -e.chamber, z: e.cylinder },
          },
        },
      },
      {
        id: "barrel",
        color,
        shape: {
          type: "strut",
          radius: e.barrel,
          from: { part: null, offset: { y: bore, z: breech } },
          to: { part: null, offset: { y: bore, z: muzzle } },
        },
      },
      {
        id: "hammer",
        color,
        shape: {
          type: "strut",
          radius: e.hammer,
          from: { part: "frame", align: { z: "min" } },
          to: { part: null, offset: { y: height, z: -e.tip } },
        },
      },
      {
        id: "gate",
        color,
        shape: {
          type: "box",
          width: e.door.thickness,
          height: e.door.height,
          depth: e.door.length,
        },
      },
    ],
    connections: [
      ...hold.connections,
      {
        parent: { part: null, offset: { y: bore } },
        child: { part: "frame", align: { z: "min" } },
      },
      {
        parent: { part: "frame", align: { x: "min", z: "max" } },
        child: { part: "gate", align: { z: "max" } },
      },
    ],
    joints: [
      ...hold.joints,
      {
        id: "hammer",
        kind: "hinge",
        at: {
          part: "frame",
          align: { z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: cocked,
        carries: ["hammer"],
      },
      {
        id: "cylinder",
        kind: "knob",
        at: {
          part: "cylinder",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        travel: 360,
        carries: ["cylinder"],
        rides: null,
        follows: {
          type: "ratio",
          id: "hammer",
          ratio: turned(1) / cocked,
        },
      },
      {
        id: "gate",
        kind: "hinge",
        at: {
          part: "gate",
          align: { z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: e.gate,
        carries: ["gate"],
        rides: null,
      },
    ],
    sites: [
      ...hold.sites,
      ...declareHandgunSights({ dimension: "sightRadius" }, e.cylinder, "surface"),
      ...(
        [
          "chamber1",
          "chamber2",
          "chamber3",
          "chamber4",
          "chamber5",
          "chamber6",
        ] as const
      ).map(
        (
          chamber,
          k: number,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeHandgun.Affordance>,
          Dimension
        > => ({
          id: chamber,
          kind: "socket",
          at: {
            part: "cylinder",
            contact: "cylinder",
            turn: { y: turned(k) },
            reach: { z: e.chamber },
          },
        }),
      ),
    ],
    physics: {
      mass:
        rounds > 0
          ? { operator: "+", left: { dimension: "mass" }, right: rounds }
          : { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
