import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CHESS_PIECE_BUILD } from "../../../internal/handheld-accessories/CHESS_PIECE_BUILD";
import { CHESS_PIECE_COLORS } from "../../../internal/handheld-accessories/CHESS_PIECE_COLORS";
import { CHESS_PIECE_DRESS } from "../../../internal/handheld-accessories/CHESS_PIECE_DRESS";
import { CHESS_PIECE_HEADS } from "../../../internal/handheld-accessories/CHESS_PIECE_HEADS";
import { CHESS_PIECE_KINDS } from "../../../internal/handheld-accessories/CHESS_PIECE_KINDS";
import { CHESS_PIECE_SIDES } from "../../../internal/handheld-accessories/CHESS_PIECE_SIDES";
import { createChessPieceArchetype } from "../../../internal/handheld-accessories/createChessPieceArchetype";
import { drawChessPiece } from "../../../internal/handheld-accessories/drawChessPiece";
import { declareChessPiecePart } from "../../../internal/table-prop-parts/declareChessPiecePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs an upright chess piece with a base socket and precision pinch. */
export namespace AutoMovieArchetypeChessPiece {
  /**
   * Build a wooden chess piece standing on its base at Y zero.
   *
   * Each kind has its own head on a foot and a stem: a crown with a cross, a
   * coronet round a ball, a mitre, a horse's head, a tower with merlons, or a
   * ball. Its height is the tournament set's unless `fixed` states another, and
   * every other size takes its share of height or base unless stated. Side
   * selects a pale or dark finish; a knight looks toward the other side, `+Z`
   * for white. Set `rest` on a board square and grasp `grip` on the stem.
   *
   * Use `detail: "high"` to show the turned rings of the foot, the hollow of the stem and
   * the curved head.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeChessPiece.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChessPiece.Affordance,
    AutoMovieArchetypeChessPiece.Dimension
  > {
    const { detail, ...piece } = params;
    const model = createChessPieceArchetype(piece);
    return dressModel(model, detail, CHESS_PIECE_DRESS, () =>
      drawChessPiece(model.parts),
    );
  }

  /**
   * The piece, which sets its size: `king`, `queen`, `bishop`, `knight`, `rook`
   * or `pawn`.
   */
  export type Kind = "king" | "queen" | "bishop" | "knight" | "rook" | "pawn";

  /** The six admitted piece kinds in descending model height. */
  export const KINDS: readonly Kind[] = CHESS_PIECE_KINDS;

  /** Selects the light `white` or dark `black` render finish. */
  export type Side = "white" | "black";

  /** The colour of each side's pieces, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Side, string>> = CHESS_PIECE_COLORS;

  /** The two accepted side labels. */
  export const SIDES: readonly Side[] = CHESS_PIECE_SIDES;

  /** Upper precision `grip` and upright `rest` at the bottom centre. */
  export type Affordance = "grip" | "rest";

  /**
   * Metres, and the measured `mass` in kilograms:
   *
   * - `height`: the whole piece.
   * - `base`: the foot's diameter; `foot`: its height.
   * - `stem`: the diameter the fingers hold; `collar`: that under the head.
   * - `head`: the head's greatest size across, a pawn's ball's diameter or a
   *   horse's head from nose to mane; `headHeight`: the head's height above the
   *   collar, all but a pawn's.
   * - `headThickness`: a horse's head from side to side.
   * - `finial`: the height of a king's cross, or of the ball on a queen or a
   *   bishop.
   * - `merlon`: the height of a rook's merlons, part of its head's; `wall`:
   *   their thickness.
   */
  export type Dimension =
    | "height"
    | "base"
    | "foot"
    | "stem"
    | "collar"
    | "head"
    | "headHeight"
    | "headThickness"
    | "finial"
    | "merlon"
    | "wall"
    | "mass";

  /** How a piece's stem is turned, in shares of the stem's height unless stated. */
  export interface IBuild {
    /** The stem's width where it leaves the foot, as a share of the base. */
    flare: number;

    /** Where it has narrowed to `stem`. */
    waist: number;

    /** Where it begins to widen again. */
    neck: number;

    /** Where it is as wide as the `collar`. */
    ring: number;

    /** The middle of the fingers' hold. */
    grip: number;

    /** The length of that hold. */
    hold: number;
  }

  /** The build of a piece that states nothing else. */
  export const BUILD: Readonly<IBuild> = CHESS_PIECE_BUILD;

  /** What stands on the stem, by which a piece is known. */
  export type Head = ITurnedHead | ICarvedHead | ITowerHead | IBallHead;

  /**
   * What every head has. The dimensions named in `across` and `rise` are those a
   * piece with it has; each takes its share where `fixed` states no size.
   */
  export interface IHeadSizes<
    Across extends Dimension,
    Rise extends Dimension,
  > {
    /** Sizes to the side, as shares of the base. */
    across: Readonly<Record<Across, number>>;

    /** Sizes up, as shares of the piece's height. */
    rise: Readonly<Record<Rise, number>>;
  }

  /** A head turned on a lathe, with something on it: a crown or a mitre. */
  export interface ITurnedHead extends IHeadSizes<
    "head",
    "headHeight" | "finial"
  > {
    type: "turned";

    /** Its outline from below, each point a share of the half width and of the height. */
    profile: readonly (readonly [out: number, up: number])[];

    /** What stands on it. */
    finial: Readonly<IBallFinial | ICutFinial>;

    /** Balls round its rim; none when absent. */
    points?: Readonly<IPoints>;
  }

  /** A ball as high as `finial`. */
  export interface IBallFinial {
    type: "ball";
  }

  /** A flat figure as high as `finial`, such as a cross. */
  export interface ICutFinial {
    type: "cut";

    /** Its outline from the front, in shares of its height. */
    outline: readonly (readonly [across: number, up: number])[];

    /** Its thickness, likewise. */
    thickness: number;
  }

  /** The points of a coronet. */
  export interface IPoints {
    /** How many. */
    count: number;

    /** The radius of each, as a share of the head's half width. */
    radius: number;

    /** How far each stands from the middle, likewise. */
    out: number;
  }

  /** A flat head cut to an outline, which looks toward the other side: a horse. */
  export interface ICarvedHead extends IHeadSizes<
    "head" | "headThickness",
    "headHeight"
  > {
    type: "carved";

    /** Its outline from the side, in head lengths ahead and head heights up. */
    outline: readonly (readonly [ahead: number, up: number])[];
  }

  /** A round tower with merlons on its wall. */
  export interface ITowerHead extends IHeadSizes<
    "head" | "wall",
    "headHeight" | "merlon"
  > {
    type: "tower";

    /** How many merlons there are, and the degrees of the round each takes. */
    merlons: Readonly<Record<"count" | "arc", number>>;
  }

  /** A ball, as high as it is wide. */
  export interface IBallHead extends IHeadSizes<"head", never> {
    type: "ball";
  }

  /** The head of each kind that states no other. */
  export const HEADS: Readonly<Record<Kind, Readonly<Head>>> = CHESS_PIECE_HEADS;

  /** Piece kind, render side, mass, optional scene ID and sizes. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Selects the head and the tournament height. */
    kind: Kind;

    /** Another head than the kind's in {@link HEADS}. */
    head?: Readonly<Head>;

    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Side, string>>>;

    /** Sizes this kind has, in place of the tournament set's. */
    fixed?: Readonly<Partial<Record<Exclude<Dimension, "mass">, number>>>;

    /** Tints the same piece geometry for `white` or `black`. */
    side: Side;

    /** Scene object ID, defaulting to `chessPiece`. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference specimen inputs for each piece kind, for display and for callers
   * without weighed pieces.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Pick<IParams, "side" | "mass">>>
  > = {
    king: { side: "white", mass: 0.048 },
    queen: { side: "white", mass: 0.043 },
    bishop: { side: "white", mass: 0.035 },
    knight: { side: "white", mass: 0.031 },
    rook: { side: "white", mass: 0.028 },
    pawn: { side: "white", mass: 0.025 },
  };

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a chess piece is made of as a part. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          | "height"
          | "base"
          | "foot"
          | "stem"
          | "collar"
          | "headHeight"
          | "headThickness"
          | "finial"
          | "merlon"
          | "wall",
          PartMeasure
        >
      >
    > {
    /** Piece kind; `pawn` when absent. */
    readonly kind?: Kind;

    /** Piece side; `white` when absent. */
    readonly side?: Side;

    /** Head width across, metres. */
    readonly headWidth?: PartMeasure;

    /** Custom head profile replacing {@link HEADS}. */
    readonly head?: Readonly<Head>;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Side, string>>>;

    /** Mass of the piece, kilograms. */
    readonly kg?: number;
  }

  /**
   * Declare a wooden chess piece standing on its base at the origin with `grip` and `rest`.
   *
   * @param params The kind, side and what differs from the tournament set.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareChessPiecePart(params, REFERENCE);
  }
}
