import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { CARTRIDGE_BOX_BUILD } from "./CARTRIDGE_BOX_BUILD";
import { CARTRIDGE_BOX_TIN_COLOR } from "./CARTRIDGE_BOX_TIN_COLOR";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_COLORS } from "./HOLSTER_COLORS";
import { UPRIGHT } from "./UPRIGHT";
import { countCartridgePlaces } from "./countCartridgePlaces";
import { declareSleeve } from "./declareSleeve";
import { drawHolster } from "./drawHolster";

/**
 * A cartridge box on its bottom, its back to the wearer at `x = 0`: the hollow
 * box, the flap hinged along its back top edge, the tins' upper parts with the
 * loose cartridges' places on their floor, and at its back two loops for a waist
 * belt over two for a shoulder belt.
 */
export function declareCartridgeBox(
  params: Parameters<typeof drawHolster>[1] & {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    color?: string;
    tinColor?: string;
    build?: Partial<AutoMovieArchetypeHolster.IBoxBuild>;
  },
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const thickness = { dimension: "thickness" } as const;
  const width = { dimension: "width" } as const;
  const flapThickness = { dimension: "flapThickness" } as const;
  const flapOpen = { dimension: "flapOpen" } as const;
  const mass = { dimension: "mass" } as const;
  const leather = params.color ?? HOLSTER_COLORS.pouch;
  const tinColor = params.tinColor ?? CARTRIDGE_BOX_TIN_COLOR;
  const { tins, sheet, loops, belt, strap } = {
    ...CARTRIDGE_BOX_BUILD,
    ...params.build,
  };
  /** Where a belt lies in its loops, on the leather at the box's back. */
  const hook = (height: number) =>
    ({
      part: null,
      offset: { x: -loops.leather, y: height },
      facing: FACING_WEARER,
    }) as const;
  /** The box's loops: a waist belt runs along `Z`, a shoulder belt up. */
  const rings = [
    { id: "beltLoop", height: belt, turn: undefined },
    { id: "strapLoop", height: strap, turn: UPRIGHT },
  ].flatMap(({ id, height, turn }) =>
    (["Rear", "Front"] as const).map((end) => ({
      id: `${id}${end}`,
      turn,
      offset: { y: height, z: (end === "Front" ? 0.5 : -0.5) * loops.apart },
    })),
  );
  const wall = { dimension: "wall" } as const;
  const walls = { operator: "*", left: 2, right: wall } as const;
  const opening = {
    across: { operator: "-", left: thickness, right: walls },
    along: { operator: "-", left: length, right: walls },
  } as const;
  const floor = {
    type: "box",
    width: opening.across,
    height: wall,
    depth: opening.along,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "cartridge box",
    draw: drawHolster("pouch", params, seed, countCartridgePlaces(tins)),
    parts: [
      declareSleeve(
        "box",
        leather,
        { across: thickness, along: length, height: depth },
        wall,
      ),
      { id: "bottom", color: leather, shape: floor },
      {
        id: "tins",
        color: tinColor,
        shape: {
          type: "box",
          width: tins.across,
          height: sheet,
          depth: tins.along,
        },
      },
      {
        id: "tinWalls",
        color: tinColor,
        shape: {
          type: "extrusion",
          outer: rectangleOutline<AutoMovieArchetypeHolster.Dimension>(
            tins.across,
            tins.along,
          ),
          holes: tins.tins.map((tin) =>
            rectangleOutline<AutoMovieArchetypeHolster.Dimension>(
              tins.across - 2 * sheet,
              tin.length - 2 * sheet,
              { x: 0, y: -(tin.start + 0.5 * tin.length) },
            ),
          ),
          depth: tins.deep,
        },
      },
      ...rings.map(({ id }) =>
        declareSleeve<AutoMovieArchetypeHolster.Dimension>(
          id,
          leather,
          {
            across: loops.gap + 2 * loops.leather,
            along: loops.reach + 2 * loops.leather,
            height: loops.breadth,
          },
          loops.leather,
        ),
      ),
      {
        id: "lid",
        color: leather,
        shape: {
          type: "box",
          width: thickness,
          height: flapThickness,
          depth: width,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "box", align: { x: "min", z: "min" }, turn: UPRIGHT },
      },
      {
        parent: { part: "box", align: { z: "min" }, turn: UPRIGHT },
        child: { part: "bottom", align: { y: "min" } },
      },
      {
        parent: {
          part: "box",
          align: { z: "max" },
          offset: { z: -tins.deep },
          turn: UPRIGHT,
        },
        child: { part: "tins", align: { y: "max" } },
      },
      {
        parent: { part: "tins", align: { y: "max" } },
        child: { part: "tinWalls", align: { z: "min" }, turn: UPRIGHT },
      },
      ...rings.map(({ id, turn, offset }) => ({
        parent: { part: null, offset },
        child: { part: id, align: { x: "max" as const }, turn },
      })),
      {
        parent: { part: "box", align: { z: "max" }, turn: UPRIGHT },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "box",
          align: { x: "min", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: flapOpen,
        carries: ["lid"],
      },
    ],
    repeats: [
      {
        course: {
          type: "places",
          places: tins.tins.flatMap(({ start, length: tin, rows }) =>
            Array.from({ length: 2 * rows }, (_, index) => ({
              part: "tins",
              align: { y: "max" as const },
              spread: {
                index: Math.floor(index / 2),
                count: rows,
                course: {
                  type: "line" as const,
                  along: "z" as const,
                  align: "min" as const,
                  length: tin,
                  space: "around" as const,
                },
              },
              offset: { x: index % 2 === 0 ? -tins.column : tins.column, z: start },
            })),
          ),
        },
        count: { dimension: "slots" },
        first: 1,
        sites: touching([{ id: "slot", at: { part: null } }]),
      },
    ],
    sites: touching([
      { id: "strap", at: hook(strap) },
      { id: "belt", at: hook(belt) },
    ]),
    relations: [
      { type: "apart", things: ["tins", "tinWalls"], from: ["box", "bottom"] },
      {
        type: "apart",
        things: ["lid"],
        from: rings.map(({ id }) => id),
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
