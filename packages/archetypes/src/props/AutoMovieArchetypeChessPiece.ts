import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Constructs an upright chess piece with a base socket and precision pinch. */
export namespace AutoMovieArchetypeChessPiece {
  /**
   * Build a wooden chess piece standing on its base at Y zero.
   *
   * Each kind uses the fixed profile at its recorded height. Side selects a
   * pale or dark finish for the same sized piece. Set `base` on a board square
   * and grasp `grip` near the head.
   *
   * @param params Required piece kind, optional side and scene ID. The defaults
   *   are `white` and `chessPiece`.
   * @returns The scaled piece with its upward pinch and base socket.
   * @throws {AutoMovieArchetypeRefusal} If the kind or side is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeChessPiece.IParams,
  ): AutoMovieArchetype<
    AutoMovieArchetypeChessPiece.Affordance,
    AutoMovieArchetypeChessPiece.Dimension
  > {
    const kind: AutoMovieArchetypeChessPiece.Kind = params.kind;
    const side: AutoMovieArchetypeChessPiece.Side = params.side ?? "white";
    const height: number = HEIGHTS[kind];
    const base: number = BASE * height;
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChessPiece.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "chessPiece",
        { height: "m", base: "m", mass: "kg" },
        undefined,
      );
    draw.derive("height", height);
    draw.derive("base", base);
    draw.derive("mass", MASS_PER_HEIGHT * height);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeChessPiece.Affordance,
      AutoMovieArchetypeChessPiece.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "chessPiece",
      name: `${side} ${kind}`,
      material: "wood",
      draw,
    });
    const color: string = side === "white" ? "#efe4cf" : "#2b2622";
    builder.rod(
      "base",
      base / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, 0.15 * height, 0),
      { color },
    );
    builder.rod(
      "body",
      base / 4,
      AutoMovieEngineVector3.create(0, 0.15 * height, 0),
      AutoMovieEngineVector3.create(0, 0.8 * height, 0),
      {
        color,
      },
    );
    builder.ball(
      "head",
      0.1 * height,
      AutoMovieEngineVector3.create(0, 0.9 * height, 0),
      { color },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0.85 * height, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "precision",
      aperture: base / 2,
      length: 0.3 * height,
    });
    builder.affordance({
      id: "base",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, 0),
      ),
      extent: null,
    });
    return builder.build(MASS_PER_HEIGHT * height);
  }

  /**
   * The piece, which sets its size: `king`, `queen`, `bishop`, `knight`, `rook`
   * or `pawn`.
   */
  export type Kind = "king" | "queen" | "bishop" | "knight" | "rook" | "pawn";

  /** The six admitted piece kinds in descending model height. */
  export const KINDS: readonly AutoMovieArchetypeChessPiece.Kind[] = [
    "king",
    "queen",
    "bishop",
    "knight",
    "rook",
    "pawn",
  ];

  /** Selects the light `white` or dark `black` render finish. */
  export type Side = "white" | "black";

  /** The two accepted side labels, with `white` as the default. */
  export const SIDES: readonly AutoMovieArchetypeChessPiece.Side[] = [
    "white",
    "black",
  ];

  /** Upper precision `grip` and upright `base` at the bottom centre. */
  export type Affordance = "grip" | "base";

  /** Piece height and base diameter in metres, and estimated mass in kilograms. */
  export type Dimension = "height" | "base" | "mass";

  /** Required piece kind and optional render side and scene ID. */
  export interface IParams {
    /** Selects one of six fixed piece heights. */
    kind: Kind;

    /**
     * Tints the same piece geometry for `white` or `black`. Defaults to
     * `white`.
     */
    side?: Side;

    /** Scene object ID, defaulting to `chessPiece`. */
    id?: string;
  }
}

/*
 * FIDE's Standards of Chess Equipment, section 2.3: "King – 9.5 cm", "Queen –
 * 8.5 cm", "Bishop – 7 cm", "Knight – 6 cm", "Rook – 5.5 cm", "Pawn – 5 cm";
 * section 2.4: "The diameter of a piece's base should measure 40-50% of its
 * height" (handbook.fide.com, version effective until 28 February 2026, read
 * 2026-11-21). The base is taken at 45 percent. The profile's proportions and
 * the weighted mass are provisional estimates.
 */
const HEIGHTS: Readonly<Record<AutoMovieArchetypeChessPiece.Kind, number>> = {
  king: 0.095,
  queen: 0.085,
  bishop: 0.07,
  knight: 0.06,
  rook: 0.055,
  pawn: 0.05,
};

/*
 * A piece's base diameter as a share of its height, within FIDE's 40 to 50
 * percent.
 */
const BASE: number = 0.45;

/*
 * A weighted piece's mass per metre of height, kilograms: a provisional
 * estimate.
 */
const MASS_PER_HEIGHT: number = 0.5;
