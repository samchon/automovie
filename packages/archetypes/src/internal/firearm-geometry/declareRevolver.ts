import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { HANDGUN_ACTIONS_CHAMBERS } from "../stage-mechanisms/HANDGUN_ACTIONS_CHAMBERS";
import { HANDGUN_ACTIONS_HAMMER } from "../stage-mechanisms/HANDGUN_ACTIONS_HAMMER";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";
import { declareOpenBarrel } from "./declareOpenBarrel";
import { placeAlongGun } from "./placeAlongGun";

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
 * is bored through and its mouth a socket on the cylinder's rear face, loaded
 * through the gate, which swings out on the right from the trough behind the
 * second chamber. The top strap ties the barrel to the frame. Five rounds load
 * it: the chamber under the hammer stays empty.
 */
export function declareRevolver(
  location: IAutoMovieCompilerLocation,
  rounds: number,
  e: AutoMovieArchetypeHandgun.IBuild,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const color: string = e.steelColor;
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
  /** A chamber's middle about the cylinder's axis, the next one on the right. */
  const chamberAt = (k: number): { x: number; y: number } => {
    const angle: number = (turned(k) * Math.PI) / 180;
    return { x: -e.chamber * Math.sin(angle), y: e.chamber * Math.cos(angle) };
  };
  const half = scaled<Dimension>(0.5, width);
  const loading = chamberAt(1);
  const trough: number = 0.5 * e.door.height;
  const middle: number = loading.y - e.chamber;
  const chambers: readonly number[] = Array.from(
    { length: HANDGUN_ACTIONS_CHAMBERS },
    (_, k) => k,
  );
  const loaded: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] =
    rounds === 0
      ? []
      : chambers.slice(1).map((k) => ({
          id: `round-${k}`,
          color: e.roundColor,
          mass: rounds / (HANDGUN_ACTIONS_CHAMBERS - 1),
          shape: {
            type: "strut",
            radius: 0.48 * e.chambers,
            from: {
              part: "cylinder",
              align: { z: "min" },
              offset: chamberAt(k),
            },
            to: {
              part: "cylinder",
              align: { z: "min" },
              offset: { ...chamberAt(k), z: 0.95 * e.cylinder },
            },
          },
        }));
  const hold = declareHandgunHold(
    { operator: "-", left: bore, right: e.bore },
    e.gripColor,
    e,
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
        // A trough on the right leads a round into the chamber beside it.
        shape: {
          type: "extrusion",
          outer: [
            { x: half, y: 0.5 * e.frame },
            { x: scaled(-1, half), y: 0.5 * e.frame },
            { x: scaled(-1, half), y: middle + trough },
            { x: loading.x + trough, y: middle + trough },
            { x: loading.x + trough, y: middle - trough },
            { x: scaled(-1, half), y: middle - trough },
            { x: scaled(-1, half), y: -0.5 * e.frame },
            { x: half, y: -0.5 * e.frame },
          ],
          depth: back,
        },
      },
      {
        id: "strap",
        color,
        shape: {
          type: "box",
          width: e.strap.width,
          // From the cylinder's top to the frame's.
          height: difference(e.bore + e.chamber, half),
          depth: e.cylinder + e.strap.lap,
        },
      },
      {
        id: "cylinder",
        color,
        shape: {
          type: "extrusion",
          outer: circleOutline<Dimension>(half),
          holes: chambers.map((k) =>
            circleOutline<Dimension>(0.5 * e.chambers, chamberAt(k)),
          ),
          depth: e.cylinder,
        },
      },
      ...loaded,
      declareOpenBarrel<Dimension>(
        "barrel",
        color,
        e.barrel,
        0.5 * e.revolverBore,
        barrel,
      ),
      {
        id: "front-sight",
        color,
        shape: {
          type: "box",
          width: 0.003,
          height: e.bore - 0.9 * e.barrel,
          depth: 0.012,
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
        parent: {
          part: "frame",
          align: { x: "min", z: "max" },
          offset: { y: middle },
        },
        child: { part: "gate", align: { z: "max" } },
      },
      {
        parent: { part: "frame", align: { y: "max", z: "max" } },
        child: { part: "strap", align: { y: "max", z: "min" } },
      },
      {
        parent: {
          part: "frame",
          align: { z: "max" },
          offset: { y: -e.chamber },
        },
        child: { part: "cylinder", align: { z: "min" } },
      },
      placeAlongGun<Dimension>("barrel", bore, breech),
      {
        // Its top is the line of aim's front end.
        parent: {
          part: "frame",
          align: { z: "max" },
          offset: { y: e.bore, z: { dimension: "sightRadius" } },
        },
        child: { part: "front-sight", align: { y: "max", z: "max" } },
      },
    ],
    joints: [
      ...hold.joints,
      {
        // @todo The trigger moves nothing. The compiler has no joint that holds
        // another; one then keeps the drawn hammer until the trigger moves, and
        // the cylinder where the hammer turned it.
        id: "hammer",
        kind: "hinge",
        at: {
          part: "frame",
          align: { z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        // The spur's read travel along its arc about the pivot.
        travel: { arc: HANDGUN_ACTIONS_HAMMER.full, radius: e.spur },
        carries: ["hammer"],
      },
      {
        id: "cylinder",
        kind: "knob",
        at: {
          part: "cylinder",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        travel: 360,
        carries: ["cylinder", ...loaded.map(({ id: part }) => part)],
        rides: null,
        follows: { type: "stroke", id: "hammer", travel: turned(1) },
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
    sites: touching([
      ...hold.sites,
      ...declareHandgunSights({ dimension: "sightRadius" }, e.cylinder, e.bore),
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
            align: { z: "min" },
            offset: chamberAt(k),
            facing: { out: { x: 0, y: 0, z: -1 } },
          },
          depth: e.cylinder,
        }),
      ),
    ]),
    physics: {
      mass: { operator: "+", left: { dimension: "mass" }, right: rounds },
      material: "composite",
      acoustic: "metal",
    },
  };
}
