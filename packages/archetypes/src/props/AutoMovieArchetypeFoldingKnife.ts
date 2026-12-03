import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Folding Knife. */
export namespace AutoMovieArchetypeFoldingKnife {
  /**
   * A folding knife whose blade swings from inside its handle to open and locks
   * there.
   *
   * The handle runs along `+Z` from its butt at the origin to the pivot at its
   * far end, its spine up (`+Y`). The blade turns about the pivot's `+X` on the
   * `blade` hinge, from folded into the handle's slot at 0, its edge inside, to
   * open and locked at 180 degrees, pointing along `+Z`: a lock holds the blade
   * at the hinge's end, which the drive's last travel keeps. `grip` is the
   * handle, taken from below; `stud` is the thumb stud on the blade's spine
   * that opens it; `point` the blade's tip.
   *
   * @param params The optional scene id.
   * @returns The knife and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeFoldingKnife.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeFoldingKnife.Affordance,
    AutoMovieArchetypeFoldingKnife.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeFoldingKnife.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "foldingKnife",
        { blade: "m", handle: "m", mass: "kg" },
        undefined,
      );
    draw.derive("blade", SIZE.blade);
    draw.derive("handle", SIZE.handle);
    draw.derive("mass", SIZE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeFoldingKnife.Affordance,
      AutoMovieArchetypeFoldingKnife.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "foldingKnife",
      name: "folding knife",
      material: "steel",
      draw,
    });
    const pivot: number = SIZE.handle - 0.008;
    builder.box(
      "handle",
      AutoMovieEngineVector3.create(SIZE.thickness, SIZE.width, SIZE.handle),
      AutoMovieEngineVector3.create(0, 0, SIZE.handle / 2),
      { color: "#3b3430" },
    );
    // Folded, the blade lies in the handle's slot, back from the pivot.
    builder.box(
      "blade",
      AutoMovieEngineVector3.create(0.002, SIZE.width * 0.7, SIZE.blade),
      AutoMovieEngineVector3.create(0, 0, pivot - SIZE.blade / 2),
      { color: "#c9ccd0" },
    );
    builder.affordance({
      id: "blade",
      kind: "hinge",
      extent: null,
      travel: 180,
      parts: ["blade"],
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, pivot),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
    });
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, -SIZE.width / 2, SIZE.handle / 2),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: SIZE.width,
      length: SIZE.handle,
    });
    builder.affordance({
      id: "stud",
      kind: "button",
      rides: "blade",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, SIZE.width * 0.35, pivot - 0.012),
      ),
      extent: null,
    });
    builder.affordance({
      id: "point",
      kind: "socket",
      rides: "blade",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, pivot - SIZE.blade),
      ),
      extent: null,
    });
    return builder.build(SIZE.mass);
  }

  /**
   * The affordance ids. The handle runs along `+Z` from its butt at the origin
   * to the pivot near its far end, its spine up `+Y`:
   *
   * - `blade`: the blade's hinge at the pivot, 8 mm short of the handle's end,
   *   its `+Y` axis along `X`. The blade turns from folded in the handle's slot
   *   at 0 to open and locked along `+Z` at its full 180 degree travel.
   * - `grip`: the handle's underside at its middle, a handle one hand holds in a
   *   power grip across the handle's 22 mm width, taken from below with `+Y`
   *   down and `+X` along `+Z`; the grasp exists at one turn only.
   * - `stud`: the thumb stud on the blade's spine near the pivot, a button the
   *   thumb pushes to open the blade, an unrotated frame that rides `blade`.
   * - `point`: the blade's tip, an unrotated socket that rides `blade`, so it
   *   lies 3 in (76 mm) beyond the pivot once the blade is open.
   */
  export type Affordance = "blade" | "grip" | "stud" | "point";

  /** The blade's length, the handle's and the mass. */
  export type Dimension = "blade" | "handle" | "mass";

  /** The scene id. */
  export interface IParams {
    /** The model's id, unique in a scene; `foldingKnife` when absent. */
    id?: string;
  }

  /** The knife's size, metres and kilograms. */
  export interface ISize {
    /** The blade's length from the pivot to the point, metres. */
    blade: number;

    /** The handle's length from butt to bolster along `Z`, metres. */
    handle: number;

    /** The handle's depth from spine to belly along `Y`, metres. */
    width: number;

    /** The handle's thickness along `X`, metres. */
    thickness: number;

    /** The knife's mass, kilograms. */
    mass: number;
  }
}

/*
 * A pocket folding knife with a three-inch blade (3 × 0.0254 m). No source is
 * read: the blade, the handle (the closed blade's length plus a bolster), its
 * thickness and width and the mass are provisional construction estimates.
 */
const SIZE: Readonly<AutoMovieArchetypeFoldingKnife.ISize> = {
  blade: 3 * 0.0254,
  handle: 3 * 0.0254 + 0.025,
  width: 0.022,
  thickness: 0.012,
  mass: 0.09,
};
