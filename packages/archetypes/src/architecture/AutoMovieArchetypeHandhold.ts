import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeHandholdData } from "../internal/building-access/AutoMovieArchetypeHandholdData";

/** Constructs the handhold archetype from its recipe. */
export namespace AutoMovieArchetypeHandhold {
  /**
   * The kinds of handhold:
   *
   * - `pole`: an upright pole from the floor to the overhead rail.
   * - `strap`: a strap loop hanging from the overhead rail.
   */
  export type Kind = "pole" | "strap";

  /**
   * The affordance ids:
   *
   * - `pole`: an upright pole, a bar along `+Y`.
   * - `rail`: the overhead rail a strap hangs from, a bar along `X`.
   * - `strap`: the strap's loop foot, a handle hooked by the fingers.
   */
  export type Affordance = "pole" | "rail" | "strap";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the pole's top, or the overhead rail's height, above the floor.
   * - `diameter`: the pole's or the rail's section.
   * - `length`: a strap's from the rail to its loop's foot, its model's.
   * - `mass`: kilograms; a strap's is its model's, the strap's alone, the rail
   *   being the vehicle's.
   */
  export type Dimension = "height" | "diameter" | "length" | "mass";

  /**
   * The straps read: HAPPICH's 625 and 673 mm straps, each with its three
   * clamping pieces' masses.
   */
  export type Strap =
    | "625 mm, 100 g"
    | "625 mm, 125 g"
    | "625 mm, 150 g"
    | "673 mm, 110 g"
    | "673 mm, 135 g"
    | "673 mm, 160 g";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "length">, number>
  > {
    /** Which handhold. */
    kind: Kind;

    /** A strap's model; drawn from the seed when absent. A pole has none. */
    strap?: Strap;

    /** The model's id, unique in a scene; `handhold` when absent. */
    id?: string;
  }

  /**
   * A handhold a standing passenger holds in a bus or a train: an upright pole,
   * or a strap hanging from the overhead rail.
   *
   * The pole stands on the floor at the origin up to the overhead rail's
   * height; its `pole` contact is the whole pole, an upright bar. A strap hangs
   * from a short run of the overhead rail along `X` above the origin, its
   * loop's foot the strap's length below the rail; its `rail` contact is the
   * overhead rail, a bar, and `strap` the loop's foot, a handle. Standing on
   * the moving floor is not modelled, so the hold is built for static use.
   *
   * @param params The kind, a strap's model and any dimension the author fixes.
   * @param seed The seed that draws a strap's model when it is not given and
   *   every dimension left free inside its band; absent, the first strap and
   *   the middle of each band.
   * @returns The handhold.
   * @throws {AutoMovieArchetypeRefusal} For a strap HAPPICH does not list or
   *   one named for a pole, a fixed dimension outside its band, or one only
   *   another kind has.
   */
  export function create(
    params: AutoMovieArchetypeHandhold.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHandhold.Affordance,
    AutoMovieArchetypeHandhold.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandhold.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandhold.Dimension>(
        "handhold",
        AutoMovieArchetypeHandhold.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeHandhold.Kind = params.kind;
    const strap: ICreateStrap = draw.model<AutoMovieArchetypeHandhold.Strap>(
      "strap",
      params.strap,
      AutoMovieArchetypeHandhold.STRAPS[kind],
    );
    const d: Partial<Record<AutoMovieArchetypeHandhold.Dimension, number>> = {
      ...draw.dimensions(
        AutoMovieArchetypeHandhold.BANDS[kind],
        AutoMovieArchetypeHandhold.BANDS,
      ),
      ...strap.figures,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeHandhold.Affordance,
      AutoMovieArchetypeHandhold.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: kind === "pole" ? "steel" : "composite",
      acoustic: kind === "pole" ? "metal" : "plastic",
      id: params.id,
      name:
        strap.name === undefined ? "grab pole" : `hanging strap ${strap.name}`,
      draw,
    });
    const height: number = d.height!;
    const diameter: number = d.diameter!;
    if (kind === "pole") {
      builder.rod(
        "pole",
        diameter / 2,
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, height, 0),
        {
          color: "#d9c21a",
          surface: "steel",
        },
      );
      builder.affordance({
        id: "pole",
        kind: "bar",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, height / 2, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        aperture: diameter,
        length: height,
      });
    } else {
      const length: number = d.length!;
      const foot: number = height - length;
      builder.rod(
        "rail",
        diameter / 2,
        AutoMovieEngineVector3.create(-ESTIMATES.run / 2, height, 0),
        AutoMovieEngineVector3.create(ESTIMATES.run / 2, height, 0),
        { color: "#b9bec4", surface: "steel" },
      );
      builder.box(
        "strap",
        AutoMovieEngineVector3.create(
          ESTIMATES.tape,
          length - AutoMovieArchetypeHandholdData.LOOP / 2,
          ESTIMATES.tape,
        ),
        AutoMovieEngineVector3.create(
          0,
          (height + foot + AutoMovieArchetypeHandholdData.LOOP / 2) / 2,
          0,
        ),
        { color: "#1d1d1d" },
      );
      builder.affordance({
        id: "rail",
        kind: "bar",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, height, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        grip: "power",
        aperture: diameter,
        length: ESTIMATES.run,
      });
      builder.affordance({
        id: "strap",
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, foot, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        grip: "hook",
      });
    }
    return builder.build(d.mass!);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["pole", "strap"];

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    diameter: "m",
    length: "m",
    mass: "kg",
  };

  /**
   * Each kind's straps, metres and kilograms, the default first; a pole has one
   * read model. Each strap read, metres and kilograms, its length and its mass
   * with one of its clamping pieces: HAPPICH Halteschlaufen / Straps catalogue
   * (02/2018): straps 625 mm long for mounting without a rotary catch lock (p.
   * 76) and 673 mm with one (p. 78), each +/-4 mm, weighing 100, 125 or 150 g
   * and 110, 135 or 160 g by clamping piece, the loop 200 mm
   * (https://www.hug-technik.com/media/e0/f3/9f/1688027593/2.8.4._Halteschlaufen.pdf).
   */
  export const STRAPS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<
          Partial<Record<Strap, Readonly<Partial<Record<Dimension, number>>>>>
        >
      >
    >
  > = {
    strap: {
      "625 mm, 100 g": { length: 0.625, mass: 0.1 },
      "625 mm, 125 g": { length: 0.625, mass: 0.125 },
      "625 mm, 150 g": { length: 0.625, mass: 0.15 },
      "673 mm, 110 g": { length: 0.673, mass: 0.11 },
      "673 mm, 135 g": { length: 0.673, mass: 0.135 },
      "673 mm, 160 g": { length: 0.673, mass: 0.16 },
    },
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    pole: {
      ...AutoMovieArchetypeHandholdData.SHARED,
      mass: AutoMovieArchetypeBand.of(
        "kg",
        3,
        6,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    strap: AutoMovieArchetypeHandholdData.SHARED,
  };

  interface ICreateStrap {
    name: AutoMovieArchetypeHandhold.Strap | undefined;
    figures: Readonly<
      Partial<Record<AutoMovieArchetypeHandhold.Dimension, number>>
    >;
  }
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `run`, the overhead rail's length a strap hangs
 * from; `tape`, a strap's tape width and thickness.
 */
const ESTIMATES: Readonly<IEstimates> = {
  run: 0.4,
  tape: 0.02,
};

interface IEstimates {
  run: number;
  tape: number;
}
