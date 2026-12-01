import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { StreetFixtureDraw } from "./internal/StreetFixtureDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Sign Post. */
export namespace AutoMovieArchetypeSignPost {
  /**
   * An upright square post carrying a STOP sign blank above its grip span.
   *
   * The sign faces +Z, and its measured lower edge bounds the upright post
   * contact. The lowest point of the fixture stands on Y = 0. The blank is the
   * R1-1 regular octagon, its across-flats size the model's. `face` is a
   * surface on the blank's front, read with model `+Y` up, whose width and
   * depth are the across-flats size and whose outline is the octagon, so
   * graphics placed in the square's four corners are clipped at the blank's
   * edge. The legend is not drawn here; a production letters it on `face` with
   * its own font.
   *
   * @param params The scene identifier, model choice and supported dimension
   *   overrides.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeSignPost.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSignPost.Affordance,
    AutoMovieArchetypeSignPost.Dimension
  > {
    const {
      builder,
      d,
    }: StreetFixtureDraw.IFixture<AutoMovieArchetypeSignPost.Affordance> =
      StreetFixtureDraw.begin(
        "signPost",
        "sign post",
        "composite",
        params,
        seed,
        "metal",
      );
    const bottom: number = d.height!;
    const size: number = d.head!;
    const side: number = d.diameter!;
    builder.box(
      "post",
      AutoMovieEngineVector3.create(side, bottom + size, side),
      AutoMovieEngineVector3.create(0, (bottom + size) / 2, 0),
      {
        color: "#9aa1a8",
      },
    );
    // The R1-1 blank is a regular octagon with flats at its top, bottom and
    // sides: its corners lie at 22.5° + k·45° on the circumradius
    // size / (2 cos 22.5°), so the across-flats size is `size`.
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      bottom + size / 2,
      side / 2 + BLANK_THICKNESS / 2,
    );
    const radius: number = size / (2 * Math.cos(Math.PI / 8));
    builder.convex(
      "sign",
      [-1, 1].flatMap((face: number): IAutoMovieVector3[] =>
        Array.from(
          { length: 8 },
          (_: unknown, k: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.create(
              radius * Math.cos(Math.PI / 8 + (k * Math.PI) / 4),
              radius * Math.sin(Math.PI / 8 + (k * Math.PI) / 4),
              (face * BLANK_THICKNESS) / 2,
            ),
        ),
      ),
      centre,
      { color: "#c8102e" },
    );
    builder.affordance({
      id: "face",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          centre.y,
          centre.z + BLANK_THICKNESS / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: size,
      depth: size,
      // The blank's octagon in the face's own XZ plane, so graphics stop at
      // its cut corners.
      outline: Array.from(
        { length: 8 },
        (_: unknown, k: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.create(
            radius * Math.cos(Math.PI / 8 + (k * Math.PI) / 4),
            0,
            radius * Math.sin(Math.PI / 8 + (k * Math.PI) / 4),
          ),
      ),
    });
    builder.affordance({
      id: "post",
      kind: "bar",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, bottom / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: side,
      length: bottom,
    });
    return builder.build(d.mass!);
  }

  /**
   * The MUTCD's STOP sign sizes by road class (2009 MUTCD Table 2B-1), each
   * fixing the octagon's across-flats size (`head`):
   *
   * - `STOP 30 in`: the 30 in sign; the default.
   * - `STOP 36 in`: the 36 in sign.
   */
  export type Model = "STOP 30 in" | "STOP 36 in";

  /**
   * The affordance ids:
   *
   * - `post`: the square post from the ground to the sign's lower edge
   *   (`height`), a bar a hand grips in a power grip across the post's side
   *   (`diameter`). Its frame sits on the axis halfway up, with `+X` up the
   *   post and `+Y` along `+Z`; its flat faces make the grasp repeat after half
   *   a turn.
   * - `face`: the sign blank's front at its centre, a surface whose `+Y` points
   *   out along `+Z`, read with local `+X` to the reader's right and local `-Z`
   *   up. It is the blank's across-flats size (`head`) square, and its outline
   *   is the octagon, so graphics stop at the cut corners.
   */
  export type Affordance = "post" | "face";

  /** The dimensions an author may fix, in the same units. */
  export type Fixed = "height" | "diameter" | "mass";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "head" | "height" | "mass";

  /**
   * The numeric overrides and optional scene identifier. The model fixes the
   * size of the sign blank.
   */
  export interface IParams extends Partial<Record<Fixed, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** The STOP road class, drawn from the seed when omitted. */
    model?: Model;
  }
}

/*
 * The estimated thickness of the sign blank, metres.
 */
const BLANK_THICKNESS: number = 0.003;
