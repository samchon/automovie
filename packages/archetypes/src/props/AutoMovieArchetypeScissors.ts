import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Scissors. */
export namespace AutoMovieArchetypeScissors {
  /**
   * A pair of scissors lying flat, its two blades on one pivot.
   *
   * The pivot is at the origin, the blades running along `+Z` and the rings
   * along `-Z`, the flat of the blades in `XZ`. The lower blade and the finger
   * ring are the prop's own frame, held in the hand; the upper blade and the
   * thumb ring turn about the pivot's `+Y` on the `pivot` hinge, from closed at
   * 0 to open at `opening` degrees. `fingerRing` is the handle the fingers
   * hold, `thumbRing` the ring the thumb works; `cut` is the fixed blade's edge
   * midway along it, where a cut advances, and `tip` its point.
   *
   * @param params The optional scene id.
   * @returns The scissors and their contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeScissors.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeScissors.Affordance,
    AutoMovieArchetypeScissors.Dimension
  > {
    const handle: number = SIZE.length - SIZE.blade;
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeScissors.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "scissors",
        { length: "m", blade: "m", mass: "kg" },
        undefined,
      );
    draw.derive("length", SIZE.length);
    draw.derive("blade", SIZE.blade);
    draw.derive("mass", SIZE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeScissors.Affordance,
      AutoMovieArchetypeScissors.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "scissors",
      name: "scissors",
      material: "steel",
      draw,
    });
    builder.box(
      "blade-lower",
      AutoMovieEngineVector3.create(0.012, 0.002, SIZE.blade),
      AutoMovieEngineVector3.create(0.004, -0.001, SIZE.blade / 2),
    );
    builder.box(
      "ring-finger",
      AutoMovieEngineVector3.create(SIZE.ring, 0.004, SIZE.ring),
      AutoMovieEngineVector3.create(0.012, -0.002, -handle + SIZE.ring / 2),
      { color: "#20262e" },
    );
    builder.box(
      "blade-upper",
      AutoMovieEngineVector3.create(0.012, 0.002, SIZE.blade),
      AutoMovieEngineVector3.create(-0.004, 0.001, SIZE.blade / 2),
    );
    builder.box(
      "ring-thumb",
      AutoMovieEngineVector3.create(SIZE.ring, 0.004, SIZE.ring),
      AutoMovieEngineVector3.create(-0.012, 0.002, -handle + SIZE.ring / 2),
      { color: "#20262e" },
    );
    builder.affordance({
      id: "pivot",
      kind: "hinge",
      extent: null,
      travel: SIZE.opening,
      parts: ["blade-upper", "ring-thumb"],
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, 0),
      ),
    });
    builder.affordance({
      id: "fingerRing",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0.012, -0.002, -handle + SIZE.ring / 2),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: SIZE.ring,
      length: SIZE.ring,
    });
    builder.affordance({
      id: "thumbRing",
      kind: "handle",
      symmetry: "round",
      rides: "pivot",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-0.012, 0.002, -handle + SIZE.ring / 2),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: SIZE.ring,
      length: SIZE.ring,
    });
    builder.affordance({
      id: "cut",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, SIZE.blade / 2),
      ),
      extent: null,
    });
    builder.affordance({
      id: "tip",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, SIZE.blade),
      ),
      extent: null,
    });
    return builder.build(SIZE.mass);
  }

  /**
   * The affordance ids. The scissors lie flat with the pivot at the origin, the
   * blades along `+Z` and the rings along `-Z`:
   *
   * - `pivot`: the hinge at the origin, its `+Y` axis vertical. It turns the
   *   upper blade and the thumb ring from closed at 0 to open at 30 degrees.
   * - `fingerRing`: the fixed lower ring on `+X`, a handle the fingers hold in a
   *   precision grip, 22 mm across. Its frame sits at the ring's centre with
   *   `+Y` up and `+X` along `+Z`.
   * - `thumbRing`: the moving upper ring on `-X`, the handle the thumb works,
   *   framed like `fingerRing` and riding `pivot`.
   * - `cut`: the fixed blade's edge midway along its 0.1 m, an unrotated socket
   *   where a cut advances.
   * - `tip`: the fixed blade's point, 0.1 m along `+Z`, an unrotated socket.
   */
  export type Affordance = "pivot" | "fingerRing" | "thumbRing" | "cut" | "tip";

  /** The overall length, the blade's and the mass. */
  export type Dimension = "length" | "blade" | "mass";

  /** The scene id. */
  export interface IParams {
    /** The model's id, unique in a scene; `scissors` when absent. */
    id?: string;
  }

  /** The scissors' size, metres, degrees and kilograms. */
  export interface ISize {
    /** The overall length from the rings' end to the tip, metres. */
    length: number;

    /** The blades' length from the pivot to the tip, metres. */
    blade: number;

    /** A finger ring's bore, metres. */
    ring: number;

    /** The widest opening of the blades, degrees. */
    opening: number;

    /** The scissors' mass, kilograms. */
    mass: number;
  }
}

/*
 * Household scissors of eight inches overall (8 × 0.0254 m), the blades about
 * the front half. No source is read: every size here, the rings' bore, the
 * blades' opening and the mass are provisional construction estimates.
 */
const SIZE: Readonly<AutoMovieArchetypeScissors.ISize> = {
  length: 8 * 0.0254,
  blade: 0.1,
  ring: 0.022,
  opening: 30,
  mass: 0.08,
};
