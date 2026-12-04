import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeMirrorData } from "../internal/mounted-fixtures/AutoMovieArchetypeMirrorData";

/** Constructs the mirror archetype from its recipe. */
export namespace AutoMovieArchetypeMirror {
  /**
   * A mirror: a framed mirror on a wall, or a standing (cheval) mirror on the
   * floor.
   *
   * A wall mirror is one of Bobrick's standard sizes, given or drawn from the
   * seed; it hangs in the `XY` plane with the wall at `z = 0` behind it and its
   * face toward `+Z`, the bottom of its reflecting surface at the standard's
   * height. A standing mirror stands on the floor at the origin, its panel
   * upright facing `+Z` on two feet running front to back. `face` is the
   * reflecting surface, a surface a person stands before and looks into, its
   * `+Y` out of the glass.
   *
   * @param params The kind, a wall mirror's size and any dimension the author
   *   fixes.
   * @param seed The seed that draws a wall mirror's size when it is not given
   *   and every dimension left free inside its band; absent, the first size and
   *   the middle of each band.
   * @returns The mirror.
   * @throws {AutoMovieArchetypeRefusal} For a size Bobrick does not list or one
   *   named for a standing mirror, a fixed dimension outside its band, or one
   *   only another kind has.
   */
  export function create(
    params: AutoMovieArchetypeMirror.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeMirror.Affordance,
    AutoMovieArchetypeMirror.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMirror.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeMirror.Dimension>(
        "mirror",
        AutoMovieArchetypeMirror.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeMirror.Kind = params.kind;
    const size: ICreateSize = draw.model<AutoMovieArchetypeMirror.Size>(
      "size",
      params.size,
      AutoMovieArchetypeMirror.SIZES[kind],
    );
    const d: Partial<Record<AutoMovieArchetypeMirror.Dimension, number>> = {
      ...draw.dimensions(
        AutoMovieArchetypeMirror.BANDS[kind],
        AutoMovieArchetypeMirror.BANDS,
      ),
      ...size.figures,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeMirror.Affordance,
      AutoMovieArchetypeMirror.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "glass",
      id: params.id,
      name:
        size.name === undefined
          ? "standing mirror"
          : `wall mirror ${size.name}`,
      draw,
    });
    const width: number = d.width!;
    const height: number = d.height!;
    let centre: ReturnType<typeof AutoMovieEngineVector3.create>;
    if (kind === "wall") {
      const frame: number = d.frame!;
      const offset: number = d.offset!;
      const bottom: number = d.bottom!;
      centre = AutoMovieEngineVector3.create(0, bottom + height / 2, offset);
      builder.box(
        "frame",
        AutoMovieEngineVector3.create(
          width + 2 * frame,
          height + 2 * frame,
          offset,
        ),
        AutoMovieEngineVector3.create(0, bottom + height / 2, offset / 2),
        { color: "#b9bec4" },
      );
    } else {
      const panel: number = height - ESTIMATES.foot;
      centre = AutoMovieEngineVector3.create(
        0,
        ESTIMATES.foot + panel / 2,
        ESTIMATES.panel / 2,
      );
      builder.box(
        "panel",
        AutoMovieEngineVector3.create(width, panel, ESTIMATES.panel),
        AutoMovieEngineVector3.create(0, ESTIMATES.foot + panel / 2, 0),
        {
          color: "#a9825a",
        },
      );
      for (const [id, sign] of [
        ["foot-left", 1],
        ["foot-right", -1],
      ] as const)
        builder.box(
          id,
          AutoMovieEngineVector3.create(
            ESTIMATES.panel,
            ESTIMATES.foot,
            d.depth!,
          ),
          AutoMovieEngineVector3.create(
            (sign * (width - ESTIMATES.panel)) / 2,
            ESTIMATES.foot / 2,
            0,
          ),
          {
            color: "#a9825a",
          },
        );
    }
    builder.affordance({
      id: "face",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width,
      depth: kind === "wall" ? height : height - ESTIMATES.foot,
    });
    return builder.build(d.mass!);
  }

  /**
   * The kinds of mirror:
   *
   * - `wall`: a framed mirror hung on a wall, one of Bobrick's standard sizes.
   * - `cheval`: a standing mirror on two feet on the floor.
   */
  export type Kind = "wall" | "cheval";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["wall", "cheval"];

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** Bobrick B-290's standard sizes, inches width by height. */
    wall: "18x30" | "18x36" | "24x30" | "24x36" | "24x48" | "24x60" | "24x72";

    /** A standing mirror has no read size names. */
    cheval: never;
  }

  /** A wall mirror's standard sizes, inches width by height: Bobrick B-290's. */
  export type Size = IKindSizes[Kind];

  /**
   * Each kind's standard sizes with the reflecting surface's width and height
   * each gives, metres, the default first: Bobrick B-290's for a wall mirror; a
   * standing mirror has one read model.
   */
  export const SIZES: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindSizes[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = {
    wall: {
      "18x30": {
        width: 18 * AutoMovieArchetypeUnits.INCH,
        height: 30 * AutoMovieArchetypeUnits.INCH,
      },
      "18x36": {
        width: 18 * AutoMovieArchetypeUnits.INCH,
        height: 36 * AutoMovieArchetypeUnits.INCH,
      },
      "24x30": {
        width: 24 * AutoMovieArchetypeUnits.INCH,
        height: 30 * AutoMovieArchetypeUnits.INCH,
      },
      "24x36": {
        width: 24 * AutoMovieArchetypeUnits.INCH,
        height: 36 * AutoMovieArchetypeUnits.INCH,
      },
      "24x48": {
        width: 24 * AutoMovieArchetypeUnits.INCH,
        height: 48 * AutoMovieArchetypeUnits.INCH,
      },
      "24x60": {
        width: 24 * AutoMovieArchetypeUnits.INCH,
        height: 60 * AutoMovieArchetypeUnits.INCH,
      },
      "24x72": {
        width: 24 * AutoMovieArchetypeUnits.INCH,
        height: 72 * AutoMovieArchetypeUnits.INCH,
      },
    },
  };

  /**
   * The affordance id: `face`, the reflecting surface, its `+Y` out of the
   * glass.
   */
  export type Affordance = "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`: a standing mirror's overall size; a wall mirror's are
   *   its standard size's.
   * - `bottom`: a wall mirror's reflecting surface's bottom edge above the floor.
   * - `frame`: a wall mirror's frame around the glass; `offset`: its face off the
   *   wall.
   * - `depth`: a standing mirror's feet front to back.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "bottom"
    | "frame"
    | "offset"
    | "depth"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    bottom: "m",
    frame: "m",
    offset: "m",
    depth: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which mirror. */
    kind: K;

    /**
     * A wall mirror's standard size; drawn from the seed when absent. A
     * standing mirror has none.
     */
    size?: IKindSizes[K];

    /** The model's id, unique in a scene; `mirror` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    wall: {
      bottom: AutoMovieArchetypeBand.metres(
        40 * AutoMovieArchetypeUnits.INCH,
        40 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMirrorData.ADA,
      ),
      frame: AutoMovieArchetypeBand.metres(
        0.75 * AutoMovieArchetypeUnits.INCH,
        0.75 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMirrorData.BOBRICK,
      ),
      offset: AutoMovieArchetypeBand.metres(
        0.75 * AutoMovieArchetypeUnits.INCH,
        0.75 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMirrorData.BOBRICK,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        4,
        15,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    cheval: {
      width: AutoMovieArchetypeBand.metres(
        52 * AutoMovieArchetypeUnits.CENTIMETRE,
        52 * AutoMovieArchetypeUnits.CENTIMETRE,
        AutoMovieArchetypeMirrorData.IKORNNES,
      ),
      height: AutoMovieArchetypeBand.metres(
        167 * AutoMovieArchetypeUnits.CENTIMETRE,
        167 * AutoMovieArchetypeUnits.CENTIMETRE,
        AutoMovieArchetypeMirrorData.IKORNNES,
      ),
      depth: AutoMovieArchetypeBand.metres(
        52 * AutoMovieArchetypeUnits.CENTIMETRE,
        52 * AutoMovieArchetypeUnits.CENTIMETRE,
        AutoMovieArchetypeMirrorData.IKORNNES,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        8,
        12,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  };

  interface ICreateSize {
    name: AutoMovieArchetypeMirror.Size | undefined;
    figures: Readonly<
      Partial<Record<AutoMovieArchetypeMirror.Dimension, number>>
    >;
  }
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `panel`, a standing mirror's frame thickness;
 * `foot`, its feet's height.
 */
const ESTIMATES: Readonly<IEstimates> = {
  panel: 0.03,
  foot: 0.04,
};

interface IEstimates {
  panel: number;
  foot: number;
}
