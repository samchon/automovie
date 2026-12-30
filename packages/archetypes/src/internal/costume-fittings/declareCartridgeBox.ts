import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { CARTRIDGE_BOX_BUILD } from "./CARTRIDGE_BOX_BUILD";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_COLORS } from "./HOLSTER_COLORS";
import { UPRIGHT } from "./UPRIGHT";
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
    slots: number;
    location?: IAutoMovieCompilerLocation;
    id?: string;
    colors?: Readonly<Partial<Record<AutoMovieArchetypeHolster.PouchColored, string>>>;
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
  const { leather, tins: tin } = { ...HOLSTER_COLORS.pouch, ...params.colors };
  const { tins, sheet, loops, belt, strap } = {
    ...CARTRIDGE_BOX_BUILD,
    ...params.build,
  };
  /** Where a belt lies in its loops, on the leather at the box's back. */
  const hook = (height: number) =>
    ({
      part: null,
      offset: { x: scaled<never>(-1, loops.leather), y: height },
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
      offset: { y: height, z: scaled<Dimension>(end === "Front" ? 0.5 : -0.5, loops.apart) },
    })),
  );
  const wall = { dimension: "wall" } as const;
  const walls = { operator: "*", left: 2, right: wall } as const;
  const opening = {
    across: { operator: "-", left: thickness, right: walls },
    along: { operator: "-", left: length, right: walls },
  } as const;
  const sheets = scaled<Dimension>(2, sheet);
  const sides = scaled<Dimension>(2, loops.leather);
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
    draw: drawHolster("pouch", params, seed),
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
        color: tin,
        shape: {
          type: "box",
          width: tins.across,
          height: sheet,
          depth: tins.along,
        },
      },
      {
        id: "tinWalls",
        color: tin,
        shape: {
          type: "extrusion",
          outer: rectangleOutline<AutoMovieArchetypeHolster.Dimension>(
            tins.across,
            tins.along,
          ),
          holes: tins.tins.map((tin) =>
            rectangleOutline<AutoMovieArchetypeHolster.Dimension>(
              difference<Dimension>(tins.across, sheets),
              difference<Dimension>(tin.length, sheets),
              { x: 0, y: scaled<Dimension>(-1, sum<Dimension>(tin.start, scaled<Dimension>(0.5, tin.length))) },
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
            across: sum<Dimension>(loops.gap, sides),
            along: sum<Dimension>(loops.reach, sides),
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
          offset: { z: scaled<never>(-1, tins.deep) },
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
    groups: [{
      index: "slot",
      count: { name: "slots", value: params.slots, least: 1, reason: "Each cartridge stands in a place of the tins." },
      sections: tins.tins.map(({ start, length: tin, rows }, index) => ({
        count: { name: `rows${index}`, value: rows, least: 1, reason: "Cartridges stand in pairs." },
        each: [-tins.column, tins.column].map((x) => ({
          sites: touching([{
            id: "slot{slot.number}",
            at: {
              part: "tins",
              align: { y: "max" },
              spread: {
                index: { dimension: "{slot.row}" },
                count: rows,
                course: { type: "line", along: "z", align: "min", length: tin, space: "around" },
              },
              offset: { x, z: start },
            },
          }]),
        })),
      })),
    }],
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

type Dimension = AutoMovieArchetypeHolster.Dimension;
