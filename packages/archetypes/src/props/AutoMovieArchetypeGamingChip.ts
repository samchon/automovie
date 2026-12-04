import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { TabletopStack } from "../internal/handheld-accessories/TabletopStack";

/** Constructs a flat plastic gaming chip with centered stacking sockets. */
export namespace AutoMovieArchetypeGamingChip {
  /**
   * Build one plastic chip lying flat in the XZ plane.
   *
   * The disc is 0.039 metres across and 0.0033 metres thick. Its diameter sets
   * the upper precision pinch aperture.
   *
   * @param params Optional scene ID, defaulting to `gamingChip`.
   * @returns The disc with centered `base` and `top` sockets and an upper grip.
   */
  export function create(
    params: AutoMovieArchetypeGamingChip.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeGamingChip.Affordance,
    AutoMovieArchetypeGamingChip.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGamingChip.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "gamingChip",
        { diameter: "m", thickness: "m", mass: "kg" },
        undefined,
      );
    draw.derive("diameter", CHIP.diameter);
    draw.derive("thickness", CHIP.thickness);
    draw.derive("mass", CHIP.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeGamingChip.Affordance,
      AutoMovieArchetypeGamingChip.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "gamingChip",
      name: "gaming chip",
      material: "plastic",
      draw,
    });
    builder.rod(
      "chip",
      CHIP.diameter / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, CHIP.thickness, 0),
      { color: "#2a6db2" },
    );
    TabletopStack.contacts(builder, CHIP.thickness, CHIP.diameter);
    return builder.build(CHIP.mass);
  }

  /**
   * The affordance ids. The chip lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the chip's diameter, its `+Y` up; any turn about it
   *   is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another chip's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another chip stacks on.
   */
  export type Affordance = TabletopStack.Contact;

  /** Disc diameter and thickness in metres, and whole mass in kilograms. */
  export type Dimension = "diameter" | "thickness" | "mass";

  /** Optional scene ID for the fixed-size chip. */
  export interface IParams {
    /** Scene object ID, defaulting to `gamingChip`. */
    id?: string;
  }

  /** The fixed chip cross-section and mass. */
  export interface IChip {
    /** Estimated disc diameter, 0.039 metres. */
    diameter: number;

    /** Estimated disc height, 0.0033 metres. */
    thickness: number;

    /** Recorded whole-chip mass, 0.01 kilograms. */
    mass: number;
  }
}

/*
 * A casino gaming chip: "The chips used in United States casinos typically
 * weigh about 10 grams" (English Wikipedia, Casino token, read 2026-11-21). No
 * read source gave the diameter or thickness, so the common 39 mm by 3.3 mm are
 * provisional estimates.
 */
const CHIP: Readonly<AutoMovieArchetypeGamingChip.IChip> = {
  diameter: 0.039,
  thickness: 0.0033,
  mass: 0.01,
};
