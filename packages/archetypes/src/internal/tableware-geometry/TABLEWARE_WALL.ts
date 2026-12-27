import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeTableware.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Half of a level outline along X and along Z. */
type Half = Readonly<Record<"x" | "z", Length>>;

const dim = quantity<Dimension>;

const halves = (x: Dimension, z: Dimension): Half => ({
  x: scaled(0.5, dim(x)),
  z: scaled(0.5, dim(z)),
});

const wallOf = (foot: Half, rim: Half) => {
  const leanOf = (axis: "x" | "z"): Length => ({
    operator: "/",
    left: {
      operator: "*",
      left: difference(rim[axis], foot[axis]),
      right: dim("thickness"),
    },
    right: dim("height"),
  });
  const lean: Half = { x: leanOf("x"), z: leanOf("z") };
  return {
    /** The outline of the foot. */
    foot,
    /** The outline of the rim. */
    rim,
    /** How far the wall leans out while it rises by the floor's thickness. */
    lean,
    /** The wall seen from above; a steep one is still as thick as the floor. */
    wall: {
      x: { operator: "max", left: lean.x, right: dim("thickness") },
      z: { operator: "max", left: lean.z, right: dim("thickness") },
    } satisfies Half,
  } as const;
};

/** Where the flaring wall of a flat piece stands, by its outline. */
export const TABLEWARE_WALL = {
  round: wallOf(halves("foot", "foot"), halves("diameter", "diameter")),
  rectangular: wallOf(
    halves("footLength", "footWidth"),
    halves("length", "width"),
  ),
} as const;
