import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { PaletteRecipe } from "../internal/handheld-accessories/PaletteRecipe";

/** Public operations for Auto Movie Archetype Palette. */
export namespace AutoMovieArchetypePalette {
  /**
   * A flat board held by one edge: a painter's palette on the thumb, a piece of
   * cloth pinched at its edge while it is sewn, or a ribbon's length stretched
   * for a ceremonial cut.
   *
   * The board lies in `XZ` centred on the origin, its upper face up. `hold` is
   * where the holding hand takes it: a palette's thumb hole near its `-X` edge,
   * a cloth's `-X` edge between thumb and fingers. `face` is its upper face,
   * the working surface, `width` along `X` and `depth` along `Z` a hand's
   * breadth in from the hold.
   *
   * @param params The kind and the optional scene id.
   * @returns The board and its contacts, metres.
   * @throws {AutoMovieArchetypeRefusal} For a kind outside the set.
   */
  export function create(
    params: AutoMovieArchetypePalette.IParams,
  ): AutoMovieArchetype<
    AutoMovieArchetypePalette.Affordance,
    AutoMovieArchetypePalette.Dimension
  > {
    const kind: AutoMovieArchetypePalette.Kind = params.kind;
    const size: AutoMovieArchetypePalette.ISize = SIZES[kind];
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePalette.Dimension> =
      new AutoMovieArchetypeDrawSession(
        kind,
        { width: "m", depth: "m", mass: "kg" },
        undefined,
      );
    draw.derive("width", size.width);
    draw.derive("depth", size.depth);
    draw.derive("mass", size.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypePalette.Affordance,
      AutoMovieArchetypePalette.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? kind,
      name: kind,
      material: kind === "palette" ? "wood" : "felt",
      draw,
    });
    builder.box(
      "board",
      AutoMovieEngineVector3.create(size.width, size.thickness, size.depth),
      AutoMovieEngineVector3.create(0, 0, 0),
      {
        color: kind === "palette" ? "#b8925a" : "#d9d2c3",
      },
    );
    const edge: number = -size.width / 2 + 0.04;
    builder.affordance({
      id: "hold",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(edge, -size.thickness / 2, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: size.thickness,
      length: 0.05,
    });
    const span: number = size.width - 0.1;
    builder.affordance({
      id: "face",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          size.width / 2 - span / 2,
          size.thickness / 2,
          0,
        ),
      ),
      extent: null,
      width: span,
      depth: size.depth,
    });
    return builder.build(size.mass);
  }

  /**
   * The kinds:
   *
   * - `palette`: a painter's hand palette held on the thumb.
   * - `cloth`: a piece of cloth pinched at its edge while it is sewn.
   * - `ribbon`: a ribbon stretched for a ceremonial cut.
   */
  export type Kind = "palette" | "cloth" | "ribbon";

  /** Both kinds. */
  export const KINDS: readonly Kind[] = PaletteRecipe.KINDS;

  /**
   * The affordance ids. The board lies flat in `XZ`, centred on the origin with
   * its upper face up:
   *
   * - `hold`: where the holding hand takes the board, on its underside 4 cm in
   *   from the `-X` edge: a palette's thumb hole, or a cloth's or ribbon's edge
   *   pinched between thumb and fingers. It is a 5 cm handle held in a
   *   precision grip across the board's thickness, framed with `+Y` down and
   *   `+X` along `+Z`; the grasp exists at one turn only.
   * - `face`: the upper face, the working surface, an unrotated frame with `+Y`
   *   up. It spans the board's `width` less 10 cm along `X`, set toward `+X`
   *   away from the hold, and its whole `depth` along `Z`.
   */
  export type Affordance = "hold" | "face";

  /** The width, the depth and the mass. */
  export type Dimension = "width" | "depth" | "mass";

  /** The kind and the scene id. */
  export interface IParams {
    /** Which board. */
    kind: Kind;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** A board's size, metres and kilograms. */
  export interface ISize {
    /** The board's extent along `X`, from the held edge across, metres. */
    width: number;

    /** The board's extent along `Z`, metres. */
    depth: number;

    /** The board's thickness along `Y`, metres, which the holding hand pinches. */
    thickness: number;

    /** The board's mass, kilograms. */
    mass: number;
  }
}

/*
 * An artist's hand palette, a sheet of cloth and a length of ribbon: flat
 * boards held in one hand, or fixed, while the other works on them. No source
 * is read: every figure is a provisional construction estimate.
 */
const SIZES: Readonly<
  Record<AutoMovieArchetypePalette.Kind, AutoMovieArchetypePalette.ISize>
> = {
  palette: { width: 0.4, depth: 0.3, thickness: 0.005, mass: 0.3 },
  cloth: { width: 0.3, depth: 0.2, thickness: 0.001, mass: 0.02 },
  ribbon: { width: 0.4, depth: 0.05, thickness: 0.001, mass: 0.01 },
};
