import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_COLORS } from "./HOLSTER_COLORS";
import { HOLSTER_STRAP } from "./HOLSTER_STRAP";
import { UPRIGHT } from "./UPRIGHT";
import { declareSleeve } from "./declareSleeve";

/**
 * A belt holster, the middle of its loop at the origin and its pouch in front:
 * a sleeve open at the mouth and at the muzzle. The mouth lies below the ride's
 * height by what stands out of it of the pistol, and a hanger carries the pouch
 * from the loop down. A strap over the pistol, where the author asks for one,
 * closes on a tab at the wearer's side and swings outward from the pouch's front.
 */
export function declareHolster(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    color?: string;
    strap?: Partial<AutoMovieArchetypeHolster.IStrap>;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const ride = { dimension: "ride" } as const;
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "wall" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const loopThickness = { dimension: "loopThickness" } as const;
  const loopHeight = { dimension: "loopHeight" } as const;
  const loopWidth = { dimension: "loopWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const leather = params.color ?? HOLSTER_COLORS.holster;
  const mouth = {
    operator: "-",
    left: ride,
    right: { dimension: "exposed" },
  } as const;
  const strap = { ...HOLSTER_STRAP, ...params.strap };
  const rise = scaled(strap.rise, { dimension: "exposed" } as const);
  /** The tab, and the strap's top and front, over and before the mouth. */
  const straps =
    params.strap === undefined
      ? []
      : [
          {
            id: "strapTab",
            width: strap.leather,
            height: difference(rise, strap.leather),
            side: "min" as const,
            up: 0,
          },
          {
            id: "strapTop",
            width: sum(thickness, strap.leather),
            height: strap.leather,
            side: "min" as const,
            up: difference(rise, strap.leather),
          },
          {
            id: "strapFront",
            width: strap.leather,
            height: sum(difference(rise, strap.leather), strap.lap),
            side: "max" as const,
            up: -strap.lap,
          },
        ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "belt holster",
    draw,
    parts: [
      {
        id: "loop",
        color: leather,
        shape: {
          type: "box",
          width: loopThickness,
          height: loopHeight,
          depth: loopWidth,
        },
      },
      {
        id: "hanger",
        color: leather,
        shape: {
          type: "box",
          width: loopThickness,
          height: {
            operator: "-",
            left: { operator: "-", left: depth, right: mouth },
            right: { operator: "*", left: 0.5, right: loopHeight },
          },
          depth: loopWidth,
        },
      },
      declareSleeve(
        "pouch",
        leather,
        { across: thickness, along: width, height: depth },
        wall,
      ),
      ...straps.map(({ id, width: across, height }) => ({
        id,
        color: leather,
        surface: "leather" as const,
        shape: {
          type: "box" as const,
          width: across,
          height,
          depth: strap.breadth,
        },
      })),
    ],
    connections: [
      {
        parent: { part: "loop", align: { y: "min" } },
        child: { part: "hanger", align: { y: "max" } },
      },
      {
        parent: { part: "loop", align: { x: "max" }, offset: { y: mouth } },
        child: { part: "pouch", align: { x: "min", z: "max" }, turn: UPRIGHT },
      },
      ...straps.map(({ id, side, up }) => ({
        parent: {
          part: "pouch",
          align: { x: side, z: "max" as const },
          turn: UPRIGHT,
          reach: { y: up },
        },
        child: { part: id, align: { x: "min" as const, y: "min" as const } },
      })),
    ],
    ...(params.strap === undefined
      ? {}
      : {
          joints: [
            {
              id: "snap" as const,
              kind: "hinge" as const,
              at: {
                part: "strapFront",
                align: { x: "max" as const, y: "min" as const },
                facing: {
                  out: { x: 0, y: 0, z: -1 },
                  along: { x: 1, y: 0, z: 0 },
                },
              },
              travel: strap.open,
              carries: ["strapFront", "strapTop"],
              rides: null,
            },
          ],
          relations: [
            {
              type: "apart" as const,
              things: ["strapFront", "strapTop"],
              from: ["pouch", "strapTab", "loop", "hanger"],
            },
          ],
        }),
    sites: touching([
      {
        id: "mount",
        kind: "socket",
        at: { part: "pouch", align: { z: "max" }, turn: UPRIGHT },
      },
      {
        id: "belt",
        kind: "hook",
        at: { part: "loop", facing: FACING_WEARER },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
