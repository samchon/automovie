import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { TABLEWARE_FORMS } from "./TABLEWARE_FORMS";
import { TABLEWARE_REFERENCE } from "./TABLEWARE_REFERENCE";
import { drawTableware } from "./drawTableware";

type Dimension = AutoMovieArchetypeTableware.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Half of a level outline along X and along Z. */
interface IHalf {
  x: Length;
  z: Length;
}

const RIMS = [
  { id: "leftEdge", edge: "max", along: 1 },
  { id: "rightEdge", edge: "min", along: -1 },
] as const;

const dim = quantity<Dimension>;

/**
 * A flat piece: a floor and a wall that flares from the foot to the rim, as thick
 * upright as the floor. Floor and wall lean alike, so another
 * piece of the same size lies on the floor without meeting the wall.
 */
export function createTablewareArchetype(
  params: AutoMovieArchetypeTableware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableware.Affordance,
  Dimension
> {
  const { location, id } = params;
  const form = params.form ?? TABLEWARE_FORMS[params.kind];
  const { color = form.color } = params;
  const rectangular: boolean = form.outline === "rectangular";
  const height = dim("height");
  const thickness = dim("thickness");
  const footLength = dim(rectangular ? "footLength" : "foot");
  const footWidth = dim(rectangular ? "footWidth" : "foot");
  const foot: IHalf = {
    x: scaled(0.5, footLength),
    z: scaled(0.5, footWidth),
  };
  const rim: IHalf = {
    x: scaled(0.5, dim(rectangular ? "length" : "diameter")),
    z: scaled(0.5, dim(rectangular ? "width" : "diameter")),
  };
  /** How far the wall leans out while it rises by the floor's thickness. */
  const lean = (axis: "x" | "z"): Length => ({
    operator: "/",
    left: {
      operator: "*",
      left: difference(rim[axis], foot[axis]),
      right: thickness,
    },
    right: height,
  });
  /** The wall seen from above; a steep one is still as thick as the floor. */
  const wall = (axis: "x" | "z"): Length => ({
    operator: "max",
    left: lean(axis),
    right: thickness,
  });
  const within = (outer: IHalf): IHalf => ({
    x: difference(outer.x, wall("x")),
    z: difference(outer.z, wall("z")),
  });
  const inside: IHalf = within(foot);
  const section = (y: Length, half: IHalf) =>
    rectangular
      ? chamferedSection<Dimension>("xz", y, half.x, half.z, dim("corner"))
      : { y, radius: half.x };
  return {
    type: "model",
    location,
    id: id ?? "tableware",
    name: form.name,
    draw: drawTableware(
      params,
      form,
      params.form === undefined ? TABLEWARE_REFERENCE[params.kind] : {},
      seed,
    ),
    parts: [
      {
        id: "well",
        shape: {
          type: "loft",
          outer: [
            section(0, inside),
            section(thickness, {
              x: sum(inside.x, lean("x")),
              z: sum(inside.z, lean("z")),
            }),
          ],
        },
        color,
      },
      {
        id: "plate",
        shape: {
          type: "loft",
          closed: true,
          outer: [section(0, foot), section(height, rim)],
          inner: [section(0, inside), section(height, within(rim))],
        },
        color,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "well", align: { y: "min" } } },
      {
        parent: { part: "well", align: { y: "min" } },
        child: { part: "plate", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        outline: "face",
        at: { part: "well", align: { y: "max" } },
      },
      ...RIMS.map((end) => ({
        id: end.id,
        symmetry: "half" as const,
        at: {
          part: "plate",
          align: { x: end.edge, y: "max" as const },
          offset: { y: scaled(-0.5, thickness) },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: end.along },
          },
        },
        aperture: thickness,
      })),
      {
        id: "underside",
        at: {
          part: "well",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: footLength,
        depth: footWidth,
      },
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftEdge", "rightEdge"],
      ]),
    },
    physics: {
      mass: dim("mass"),
      material: form.material,
      acoustic: form.acoustic,
    },
  };
}
