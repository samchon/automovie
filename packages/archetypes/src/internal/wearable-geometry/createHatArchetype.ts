import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { createBaseballCap } from "../hat-style/createBaseballCap";
import { createBeanie } from "../hat-style/createBeanie";
import { hatPinch } from "../hat-style/hatPinch";
import { hatSeat } from "../hat-style/hatSeat";
import { drawWearable } from "./drawWearable";

type Amount = IAutoMovieModelDeclaration.IBind<
  number,
  AutoMovieArchetypeHat.Dimension
>;

/** How far fingers reach in over the brim, metres. */
const REACH = 0.02;

/** A hat standing on its round brim or rim, the crown toward `+Y`. */
export function createHatArchetype(
  params: AutoMovieArchetypeHat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
  if (params.style === "baseballCap") return createBaseballCap(params, seed);
  if (params.style === "beanie") return createBeanie(params, seed);
  const height = quantity("height");
  const thickness = quantity("thickness");
  const rim = scaled(0.5, quantity("width"));
  const crown = scaled(0.5, quantity("depth"));
  const inside = difference(crown, thickness);
  const seat = difference(height, thickness);
  const inset = difference(rim, REACH);
  const lip = scaled(0.5, thickness);
  const look = { color: "#3a3d42", surface: "fabric" } as const;
  /** A round of the hat at one height. */
  const round = (y: Amount, radius: Amount) => ({ y, radius, segments: 32 });
  return {
    type: "model",
    id: params.id ?? "wearable",
    location: params.location,
    name: "hat",
    draw: drawWearable("hat", params, seed),
    parts: [
      {
        id: "brim",
        shape: {
          type: "loft",
          closed: true,
          outer: [round(0, rim), round(thickness, rim)],
          inner: [round(0, inside), round(thickness, inside)],
        },
        ...look,
      },
      {
        id: "crown",
        shape: {
          type: "loft",
          closed: true,
          outer: [round(thickness, crown), round(seat, crown)],
          inner: [round(thickness, inside), round(seat, inside)],
        },
        ...look,
      },
      {
        id: "top",
        shape: {
          type: "loft",
          outer: [round(seat, crown), round(height, crown)],
        },
        ...look,
      },
    ],
    sites: [
      hatPinch(
        "hold",
        { x: scaled(-1, inset), y: lip },
        { x: -1, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
        thickness,
      ),
      hatPinch(
        "leftBrim",
        { x: inset, y: lip },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
        thickness,
      ),
      hatPinch(
        "frontBrim",
        { y: lip, z: inset },
        { x: 0, y: 0, z: 1 },
        { x: 1, y: 0, z: 0 },
        thickness,
      ),
      ...hatSeat(inside),
    ],
    physics: {
      mass: quantity("mass"),
      material: "felt",
      acoustic: "soft",
    },
  };
}
