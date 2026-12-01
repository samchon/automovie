import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { ObstacleDraw } from "./internal/ObstacleDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Crowd Barrier. */
export namespace AutoMovieArchetypeCrowdBarrier {
  /**
   * A steel crowd barrier with feet, pickets and an accessible upper rail.
   *
   * The frame's drawn height, tube size and picket spacing place a grip on its
   * real upper rail. The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCrowdBarrier.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCrowdBarrier.Affordance,
    AutoMovieArchetypeCrowdBarrier.Dimension
  > {
    const {
      builder,
      d,
    }: ObstacleDraw.IObstacle<AutoMovieArchetypeCrowdBarrier.Affordance> =
      ObstacleDraw.begin(
        "crowdBarrier",
        "crowd barrier",
        "steel",
        params,
        seed,
      );
    const length: number = d.length!;
    const height: number = d.height!;
    const r: number = d.tube! / 2;
    const z: number = AutoMovieArchetypeCrowdBarrier.ESTIMATES.foot / 2;
    const rail: number = height - r;
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      const x: number = sign * (length / 2 - r);
      builder.rod(
        `foot-${side}`,
        r,
        AutoMovieEngineVector3.create(x, r, 0),
        AutoMovieEngineVector3.create(
          x,
          r,
          AutoMovieArchetypeCrowdBarrier.ESTIMATES.foot,
        ),
        {
          color: "#a7abb0",
        },
      );
      builder.rod(
        `post-${side}`,
        r,
        AutoMovieEngineVector3.create(x, 2 * r, z),
        AutoMovieEngineVector3.create(x, rail, z),
        {
          color: "#a7abb0",
        },
      );
    }
    builder.rod(
      "rail-top",
      r,
      AutoMovieEngineVector3.create(-length / 2 + r, rail, z),
      AutoMovieEngineVector3.create(length / 2 - r, rail, z),
      {
        color: "#a7abb0",
      },
    );
    builder.rod(
      "rail-bottom",
      r,
      AutoMovieEngineVector3.create(
        -length / 2 + r,
        AutoMovieArchetypeCrowdBarrier.ESTIMATES.bottomRail,
        z,
      ),
      AutoMovieEngineVector3.create(
        length / 2 - r,
        AutoMovieArchetypeCrowdBarrier.ESTIMATES.bottomRail,
        z,
      ),
      { color: "#a7abb0" },
    );
    const span: number = length - 2 * d.tube!;
    const count: number = Math.floor(span / d.spacing!) - 1;
    for (let k: number = 1; k <= count; k++) {
      const x: number = -span / 2 + (span * k) / (count + 1);
      builder.rod(
        `picket-${k}`,
        AutoMovieArchetypeCrowdBarrier.ESTIMATES.picket / 2,
        AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeCrowdBarrier.ESTIMATES.bottomRail,
          z,
        ),
        AutoMovieEngineVector3.create(x, rail, z),
        {
          color: "#a7abb0",
        },
      );
    }
    builder.affordance({
      id: "rail",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, rail, z),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.tube!,
      length: length - 2 * d.tube!,
    });
    return builder.build(d.mass!);
  }

  /**
   * The affordance id `rail`: the barrier's top rail, its axis one tube radius
   * below `height`, a bar a hand grips in a power grip round the `tube`'s
   * diameter or a person leans on. It runs the barrier's `length` less one tube
   * at each end, framed at its middle with `+Y` up and `+X` along the rail; any
   * turn about it is the same grasp. The barrier is approached from `+Z`.
   */
  export type Affordance = "rail";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "height" | "length" | "mass" | "spacing" | "tube";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** The estimated feet, bottom-rail height and picket diameter, metres. */
  export const ESTIMATES: Readonly<AutoMovieArchetypeCrowdBarrier.IEstimates> =
    {
      foot: 0.6,
      bottomRail: 0.15,
      picket: 0.016,
    };

  /** The barrier's estimated construction sizes, the shape of `ESTIMATES`. */
  export interface IEstimates {
    /** Each foot's length, front to back, metres. */
    foot: number;

    /** The bottom rail's height, metres. */
    bottomRail: number;

    /** Each picket's diameter, metres. */
    picket: number;
  }
}
