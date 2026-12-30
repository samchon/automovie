import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { caughtUntil } from "../rig-ties/caughtUntil";
import { neverBack } from "../rig-ties/neverBack";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";
import { declareOpenBarrel } from "./declareOpenBarrel";
import { placeAlongGun } from "./placeAlongGun";

/**
 * A revolver: the frame over the grip, as wide as the cylinder it holds, the
 * hammer at its rear and the barrel ahead of the cylinder.
 *
 * The hammer turns the cylinder on by one chamber as it reaches full cock, and
 * the bolt keeps it there when the trigger lets the hammer fall. Each chamber
 * is bored through and its mouth a socket on the cylinder's rear face, loaded
 * through the gate, which swings out on the right from the trough behind the
 * second chamber. The top strap ties the barrel to the frame. Five rounds load
 * it: the chamber under the hammer stays empty.
 */
export function declareRevolver(
  location: IAutoMovieCompilerLocation | undefined,
  rounds: IAutoMovieModelDeclaration.IExpression<Dimension> | undefined,
  e: AutoMovieArchetypeHandgun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeHandgun.Colored, string>>,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const color: string = colors.steel;
  const height: Quantity = { dimension: "height" };
  const width: Quantity = { dimension: "width" };
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const bore: Quantity = { operator: "-", left: height, right: e.bore };
  const muzzle: Quantity = { operator: "-", left: length, right: e.tip };
  const breech: Quantity = { operator: "-", left: muzzle, right: barrel };
  const back: Quantity = { operator: "-", left: breech, right: e.cylinder };
  /** The cylinder's turn after `chambers` chambers, degrees. */
  const turned = (chambers: number) =>
    quotient<Dimension>(scaled<Dimension>(360, chambers), CHAMBERS.length);
  /** A chamber's middle about the cylinder's axis, the next one on the right. */
  const chamberAt = (k: number) => ({
    x: scaled<Dimension>(scaled<Dimension>(-1, e.chamber), { function: "sin", of: turned(k) }),
    y: scaled<Dimension>(e.chamber, { function: "cos", of: turned(k) }),
  });
  /** The hammer's angle in degrees from its spur's travel along the arc. */
  const cocked = (travel: number) =>
    scaled<Dimension>(quotient<Dimension>(180, Math.PI), quotient<Dimension>(travel, e.spur));
  const half = scaled<Dimension>(0.5, width);
  const loading = chamberAt(1);
  const trough = scaled<Dimension>(0.5, e.door.height);
  const middle = difference(loading.y, e.chamber);
  const flank = sum(loading.x, trough);
  const over = sum(middle, trough);
  const under = difference(middle, trough);
  const chambers: readonly number[] = Array.from(
    { length: CHAMBERS.length },
    (_, k) => k,
  );
  const loaded = rounds !== undefined;
  const hold = declareHandgunHold(
    { operator: "-", left: bore, right: e.bore },
    colors.grip,
    colors.fittings,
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
            { x: half, y: scaled<Dimension>(0.5, e.frame) },
            { x: scaled(-1, half), y: scaled<Dimension>(0.5, e.frame) },
            { x: scaled(-1, half), y: over },
            { x: flank, y: over },
            { x: flank, y: under },
            { x: scaled(-1, half), y: under },
            { x: scaled(-1, half), y: scaled<Dimension>(-0.5, e.frame) },
            { x: half, y: scaled<Dimension>(-0.5, e.frame) },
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
          height: difference(sum<Dimension>(e.bore, e.chamber), half),
          depth: sum<Dimension>(e.cylinder, e.strap.lap),
        },
      },
      {
        id: "cylinder",
        color,
        shape: {
          type: "extrusion",
          outer: circleOutline<Dimension>(half),
          holes: chambers.map((k) =>
            circleOutline<Dimension>(scaled<Dimension>(0.5, e.chambers), chamberAt(k)),
          ),
          depth: e.cylinder,
        },
      },
      ...(loaded
        ? [
            {
              id: "round",
              color: colors.rounds,
              mass: quotient<Dimension>(rounds, difference<Dimension>(CHAMBERS.length, 1)),
              shape: {
                type: "strut" as const,
                radius: scaled<Dimension>(e.cartridge.radius, e.chambers),
                from: { part: null },
                to: { part: null, offset: { z: scaled<Dimension>(e.cartridge.length, e.cylinder) } },
              },
            },
          ]
        : []),
      declareOpenBarrel<Dimension>(
        "barrel",
        color,
        e.barrel,
        scaled<Dimension>(0.5, e.revolverBore),
        barrel,
      ),
      {
        id: "front-sight",
        color,
        shape: {
          type: "box",
          width: e.post.width,
          // Its foot is sunk into the barrel, whose top is round.
          height: difference<Dimension>(e.bore, scaled<Dimension>(e.post.foot, e.barrel)),
          depth: e.post.length,
        },
      },
      {
        id: "hammer",
        color,
        shape: {
          type: "strut",
          radius: e.hammer,
          from: { part: "frame", align: { z: "min" } },
          to: { part: null, offset: { y: height, z: scaled<Dimension>(-1, e.tip) } },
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
    ...(loaded
      ? {
          repeats: [
            {
              parts: ["round"],
              first: 1,
              course: {
                type: "places" as const,
                places: chambers.slice(1).map((k) => ({
                  part: "cylinder",
                  align: { z: "min" as const },
                  turn: { z: turned(k) },
                  reach: { y: e.chamber },
                })),
              },
            },
          ],
        }
      : {}),
    fits: [
      {
        parts: ["front-sight", "barrel"],
        depth: scaled<Dimension>(difference<Dimension>(1, e.post.foot), e.barrel),
      },
      { parts: ["strap", "barrel"], depth: e.barrel },
      { parts: ["frame", "hammer"], depth: e.hammer },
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
          offset: { y: scaled<Dimension>(-1, e.chamber) },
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
        id: "hammer",
        kind: "hinge",
        at: {
          part: "frame",
          align: { z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        // The spur's travel along its arc about the pivot.
        travel: { arc: e.hammerTravel.full, radius: e.spur },
        carries: ["hammer"],
      },
      {
        id: "cylinder",
        kind: "hinge",
        at: {
          part: "cylinder",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        travel: 360,
        carries: ["cylinder", ...(loaded ? ["round"] : [])],
        rides: null,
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
      ...CHAMBERS.map(
        (
          chamber,
          k: number,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeHandgun.Affordance>,
          Dimension
        > => ({
          id: chamber,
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
    rig: {
      couplings: [
        caughtUntil<Dimension>(
          "hammer",
          "trigger",
          scaled(e.release, { dimension: "triggerTravel" }),
          [cocked(e.hammerTravel.half), cocked(e.hammerTravel.full)],
        ),
        {
          // The hand on the hammer pushes the next tooth of the ratchet, and
          // slides back over it when the hammer falls.
          type: "table",
          id: "cylinderHand",
          leader: { of: "hammer" },
          follower: { of: "cylinder" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: cocked(e.hammerTravel.full), follower: turned(1) },
          ],
          oneWay: { toward: "greater", pitch: turned(1) },
        },
        neverBack<Dimension>("cylinder", 360, turned(1)),
      ],
    },
    physics: {
      mass: { operator: "+", left: { dimension: "mass" }, right: rounds ?? 0 },
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeHandgun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/** The cylinder's chambers, the first under the hammer. */
const CHAMBERS = [
  "chamber1",
  "chamber2",
  "chamber3",
  "chamber4",
  "chamber5",
  "chamber6",
] as const;
