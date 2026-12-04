import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeKettlebellData } from "../internal/load-models/AutoMovieArchetypeKettlebellData";

/** Constructs the kettlebell archetype from its recipe. */
export namespace AutoMovieArchetypeKettlebell {
  /**
   * A kettlebell: a round body with a handle looped over its top, held in one
   * hand or both.
   *
   * It stands on the floor at the origin, the body a ball whose lowest point is
   * the origin, the handle a level bar along `X` at the top joined to the body
   * by two uprights. A competition bell has one size for every mass, so the
   * mass does not change the shape. `grip` is the handle's bar, taken from
   * above.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The kettlebell.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeKettlebell.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeKettlebell.Affordance,
    AutoMovieArchetypeKettlebell.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeKettlebell.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeKettlebell.Dimension>(
        "kettlebell",
        AutoMovieArchetypeKettlebell.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeKettlebell.Kind =
      params.kind ?? "competition";
    const d: Partial<Record<AutoMovieArchetypeKettlebell.Dimension, number>> =
      draw.dimensions(
        AutoMovieArchetypeKettlebell.BANDS[kind],
        AutoMovieArchetypeKettlebell.BANDS,
      );
    const body: number = d.diameter! / 2;
    const slim: number = d.handleDiameter! / 2;
    const top: number = d.height! - slim;
    const half: number = AutoMovieArchetypeKettlebell.WINDOW / 2 + slim;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeKettlebell.Affordance,
      AutoMovieArchetypeKettlebell.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "steel",
      id: params.id,
      name: "kettlebell",
      draw,
    });
    builder.ball("body", body, AutoMovieEngineVector3.create(0, body, 0), {
      color: "#2c2f33",
    });
    builder.rod(
      "handle",
      slim,
      AutoMovieEngineVector3.create(-half, top, 0),
      AutoMovieEngineVector3.create(half, top, 0),
      { color: "#b8bcc2" },
    );
    for (const side of [1, -1] as const)
      builder.rod(
        side === 1 ? "horn-left" : "horn-right",
        slim,
        AutoMovieEngineVector3.create(side * half, top, 0),
        AutoMovieEngineVector3.create(side * half, body, 0),
        { color: "#b8bcc2" },
      );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.handleDiameter!,
      length: AutoMovieArchetypeKettlebell.WINDOW,
    });
    return builder.build(d.mass!);
  }

  /**
   * The kinds of kettlebell: `competition`, a competition bell of one size for
   * every mass.
   */
  export type Kind = "competition";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["competition"];

  /**
   * The handle's clear width between its horns, metres. An estimate, not read
   * at a source: room for one hand, or two side by side with the thumbs over.
   */
  export const WINDOW: number = 0.12;

  /** The affordance ids: `grip`, the handle's level bar, taken from above. */
  export type Affordance = "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: from the floor to the handle's top.
   * - `diameter`: the body's.
   * - `handleDiameter`: the handle's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "diameter" | "handleDiameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    diameter: "m",
    handleDiameter: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which kettlebell; `competition` when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `kettlebell` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    competition: {
      height: AutoMovieArchetypeBand.metres(
        0.28,
        0.28,
        AutoMovieArchetypeKettlebellData.BELL,
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.21,
        0.21,
        AutoMovieArchetypeKettlebellData.BELL,
        true,
      ),
      handleDiameter: AutoMovieArchetypeBand.metres(
        0.033,
        0.035,
        AutoMovieArchetypeKettlebellData.BELL,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        8,
        32,
        "an estimate of the range a gym carries, from the lightest common bell to the heaviest the sport lifts; the rule's text was not read",
        true,
      ),
    },
  };
}
