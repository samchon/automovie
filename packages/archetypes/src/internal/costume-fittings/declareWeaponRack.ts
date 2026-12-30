import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieCountedGroup,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { UPRIGHT } from "./UPRIGHT";
import { WEAPON_RACK_BUILD } from "./WEAPON_RACK_BUILD";
import { WEAPON_RACK_COLOR } from "./WEAPON_RACK_COLOR";

/**
 * A base on the floor, a round post at each end and a top rail between them.
 * Equal bays between the posts each have a seat sunk into the base and a
 * notch between two teeth on the rail's front.
 *
 * @param draw The rack's sizes.
 * @param params The author's parameters.
 * @param slots How many bays stand between the posts.
 */
export function declareWeaponRack(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWeaponRack.Dimension>,
  params: AutoMovieArchetypeWeaponRack.IParams,
  slots: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponRack.Affordance,
  AutoMovieArchetypeWeaponRack.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const base = { dimension: "base" } as const;
  const post = { dimension: "post" } as const;
  const mass = { dimension: "mass" } as const;
  const between = {
    operator: "-",
    left: width,
    right: { operator: "*", left: 2, right: post },
  } as const;
  type Dimension = AutoMovieArchetypeWeaponRack.Dimension;
  type Scope = Dimension | IAutoMovieCountedGroup.Index<"slot">;
  const index = { dimension: "{slot}" } as const;
  const middle = scaled<Dimension>(0.5, difference<Dimension>(slots, 1));
  const bay = {
    operator: "/",
    left: between,
    right: slots,
  } as const;
  const { seat, notch } = { ...WEAPON_RACK_BUILD, ...params.build };
  const spread = {
    index, count: slots,
    course: { type: "line", along: "x", align: "center", length: between, space: "around" },
  } as const;
  const color: string = params.color ?? WEAPON_RACK_COLOR;
  const stem = difference(difference(height, base), post);
  const postRadius = { operator: "*", left: 0.5, right: post } as const;
  const posts = [
    { id: "leftPost", end: "min", inset: postRadius },
    {
      id: "rightPost",
      end: "max",
      inset: { operator: "*", left: -0.5, right: post } as const,
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "weaponRack",
    name: "weapon rack",
    draw,
    parts: [
      {
        id: "base",
        color,
        shape: {
          type: "box",
          width,
          height: difference(base, seat.recess),
          depth,
        },
      },
      {
        id: "seats",
        color,
        shape: {
          type: "extrusion",
          outer: rectangleOutline(width, depth),
          depth: seat.recess,
        },
      },
      ...posts.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          AutoMovieArchetypeWeaponRack.Dimension
        > => ({
          id: side.id,
          color,
          shape: {
            type: "cylinder",
            radius: postRadius,
            height: stem,
          },
        }),
      ),
      {
        id: "rail",
        color,
        shape: {
          type: "box",
          width,
          height: post,
          depth: difference(post, notch.depth),
        },
      },
    ],
    relations: [{ type: "apart", things: ["leftPost"], from: ["rightPost"] }],
    connections: [
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "seats", align: { z: "min" }, turn: UPRIGHT },
      },
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...posts.map((side) => ({
        parent: {
          part: "base",
          align: { x: side.end, y: "max" } as const,
          offset: { x: side.inset, y: seat.recess },
        },
        child: { part: side.id, align: { y: "min" } as const },
      })),
      {
        parent: { part: null, offset: { y: height, z: scaled(-0.5, post) } },
        child: { part: "rail", align: { y: "max", z: "min" } },
      },
    ],
    groups: [{
      count: { name: "slots", value: slots, least: 1, reason: "Each weapon has its slot." },
      index: "slot",
      atFirst: {
        parts: [
          {
            id: "tooth",
            color,
            shape: {
              type: "box",
              width: difference(bay, notch.width),
              height: post,
              depth: notch.depth,
            },
          },
        ],
        repeats: [
          {
            parts: ["tooth"],
            at: { part: "rail", align: { z: "max" } },
            course: { type: "line", along: "x", align: "center", length: between },
            count: sum<Dimension>(slots, 1),
          },
        ],
        connections: [
          { parent: { part: null }, child: { part: "tooth", align: { z: "min" } } },
        ],
      },
      each: {
        holes: {
          seats: [rectangleOutline<Scope>(seat.width, seat.depth, {
            x: scaled<Scope>(difference<Scope>(index, middle), bay), y: 0,
          })],
        },
        sites: touching([
          {
            id: "slot{slot.next}",
            at: { part: "base", align: { y: "max" }, spread },
            width: seat.width,
            depth: seat.depth,
          },
          {
            id: "rail{slot.next}",
            at: {
              part: "rail", align: { z: "max" }, spread,
              facing: { out: { x: 0, y: 0, z: 1 } },
            },
          },
        ]),
      },
    }],
    physics: { mass, material: "wood" },
  };
}
