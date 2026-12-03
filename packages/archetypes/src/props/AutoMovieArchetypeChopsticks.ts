import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Constructs a fixed lower chopstick and one hinged upper chopstick. */
export namespace AutoMovieArchetypeChopsticks {
  /**
   * Build two equal wooden sticks around the fixed lower stick's `+Z` axis.
   *
   * The upper stick pivots one third along its shaft around `+X`. It closes
   * through 12 degrees at `pinch`, when both rods meet at the fixed `tips`
   * socket. The grip stays one third along the lower stick.
   *
   * @param params Optional scene ID, defaulting to `chopsticks`.
   * @returns The articulated pair with its grip, hinge and tip contact.
   */
  export function create(
    params: AutoMovieArchetypeChopsticks.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeChopsticks.Affordance,
    AutoMovieArchetypeChopsticks.Dimension
  > {
    const r: number = SIZE.diameter / 2;
    const fulcrum: number = SIZE.length / 3;
    const angle: number = (SIZE.spread * Math.PI) / 360;
    const openAxis: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      Math.sin(angle),
      Math.cos(angle),
    );
    // Put the closed contact at the end of both rounded collider stems.
    const tip: number = SIZE.length - r;
    const reach: number = tip - fulcrum;
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      SIZE.diameter,
      reach * openAxis.y,
      tip - reach * openAxis.z,
    );
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChopsticks.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "chopsticks",
        { length: "m", diameter: "m", mass: "kg" },
        undefined,
      );
    draw.derive("length", SIZE.length);
    draw.derive("diameter", SIZE.diameter);
    draw.derive("mass", SIZE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeChopsticks.Affordance,
      AutoMovieArchetypeChopsticks.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "chopsticks",
      name: "chopsticks",
      material: "wood",
      draw,
    });
    builder.rod(
      "lower",
      r,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, 0, SIZE.length),
      {
        color: "#a0743c",
      },
    );
    builder.rod(
      "upper",
      r,
      AutoMovieEngineVector3.addScaled(pivot, openAxis, -fulcrum),
      AutoMovieEngineVector3.addScaled(pivot, openAxis, SIZE.length - fulcrum),
      { color: "#a0743c" },
    );
    builder.affordance({
      id: "pinch",
      kind: "hinge",
      extent: null,
      travel: SIZE.spread,
      parts: ["upper"],
      frame: AutoMovieArchetypeFrame.facing(
        pivot,
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
    });
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, r, fulcrum),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: 3 * SIZE.diameter,
      length: 0.06,
    });
    builder.affordance({
      id: "tips",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(r, 0, tip),
      ),
      extent: null,
    });
    return builder.build(SIZE.mass);
  }

  /** Fixed `grip`, upper-stick `pinch` hinge and fixed `tips` contact socket. */
  export type Affordance = "pinch" | "grip" | "tips";

  /** Both rods' length and diameter in metres, and pair mass in kilograms. */
  export type Dimension = "length" | "diameter" | "mass";

  /** The scene ID of the fixed-size pair. */
  export interface IParams {
    /** Scene object ID, defaulting to `chopsticks`. */
    id?: string;
  }

  /** Recipe measurements for the pair's wooden rods and upper-stick travel. */
  export interface ISize {
    /** Length of each rod, 0.24 metres. */
    length: number;

    /** Diameter of both rods, 0.006 metres. */
    diameter: number;

    /** Upper-stick travel from rest toward the lower stick, 12 degrees. */
    spread: number;

    /** Total pair mass of 0.02 kilograms. */
    mass: number;
  }
}

/*
 * An adult's pair of chopsticks: 0.24 m long, the length Hsu and Wu found best
 * for adults, and 6 mm across, the diameter Chan (1999, Int J Ind Ergon) found
 * best for food-pinching efficiency, both as the 2017 MATEC Web of Conferences
 * study of chopstick operation summarizes them
 * (https://www.matec-conferences.org/10.1051/matecconf/201711901017, read
 * through its search summary). The spread and the mass are provisional
 * construction estimates.
 */
const SIZE: Readonly<AutoMovieArchetypeChopsticks.ISize> = {
  length: 0.24,
  diameter: 0.006,
  spread: 12,
  mass: 0.02,
};
