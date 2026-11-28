import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";

/**
 * One raw mark read from a frame, before any interpretation.
 *
 * A primitive says what is on the sheet, never what it means. Two readers who
 * disagree about a wall still agree about the two lines they both saw, which is
 * what keeps the disagreement recoverable.
 *
 * Every point must lie inside its frame's extent. The tagged `type` fixes each
 * family's point count and whether it carries literal text. Only `line`,
 * `polyline`, and `region` marks can be promoted to metric geometry; an `arc`,
 * `text`, or `level-marker` mark is recorded but withheld as unsupported
 * geometry.
 */
export type IAutoMovieObservedPrimitive =
  | IAutoMovieObservedPrimitive.ILine
  | IAutoMovieObservedPrimitive.IArc
  | IAutoMovieObservedPrimitive.IPolyline
  | IAutoMovieObservedPrimitive.IRegion
  | IAutoMovieObservedPrimitive.IText
  | IAutoMovieObservedPrimitive.ILevelMarker;

/** Observed mark families and their accepted input spellings. */
export namespace IAutoMovieObservedPrimitive {
  /** The mark family discriminator. */
  export type Type = IAutoMovieObservedPrimitive["type"];

  /** A tagged mark, or its earlier spelling that names the family as `kind`. */
  export type IInput = IAutoMovieObservedPrimitive | ILegacy;

  /** Each family's earlier spelling, with `kind` in place of `type`. */
  export type ILegacy = {
    [Kind in Type]: Omit<
      Extract<IAutoMovieObservedPrimitive, { type: Kind }>,
      "type"
    > &
      ILegacyKind<Kind>;
  }[Type];

  /** The family field of an earlier spelling. */
  export interface ILegacyKind<Kind extends Type> {
    /** The mark family, as the earlier spelling named it. */
    kind: Kind;

    /** Absent on the earlier spelling. */
    type?: undefined;
  }

  /** Identity and source frame shared by every mark. */
  export interface IBase {
    /** Stable, non-blank primitive identity, unique within the document. */
    id: string;

    /** Frame this mark was read from. */
    frame: string;
  }

  /** A straight mark between two points. */
  export interface ILine extends IBase {
    /** Discriminator of a line mark. */
    type: "line";

    /** Its two end points in frame units. */
    points: [IAutoMovieDesignPoint, IAutoMovieDesignPoint];

    /** A line carries no literal text. */
    text: null;
  }

  /** An arc mark defined by three points. */
  export interface IArc extends IBase {
    /** Discriminator of an arc mark. */
    type: "arc";

    /** Its three defining points in frame units. */
    points: [
      IAutoMovieDesignPoint,
      IAutoMovieDesignPoint,
      IAutoMovieDesignPoint,
    ];

    /** An arc carries no literal text. */
    text: null;
  }

  /** An open chain of at least two points. */
  export interface IPolyline extends IBase {
    /** Discriminator of a polyline mark. */
    type: "polyline";

    /** Its vertices in order, in frame units. */
    points: [
      IAutoMovieDesignPoint,
      IAutoMovieDesignPoint,
      ...IAutoMovieDesignPoint[],
    ];

    /** A polyline carries no literal text. */
    text: null;
  }

  /** A closed region of at least three points. */
  export interface IRegion extends IBase {
    /** Discriminator of a region mark. */
    type: "region";

    /** Its boundary vertices in order, in frame units. */
    points: [
      IAutoMovieDesignPoint,
      IAutoMovieDesignPoint,
      IAutoMovieDesignPoint,
      ...IAutoMovieDesignPoint[],
    ];

    /** A region carries no literal text. */
    text: null;
  }

  /** A text annotation at one point. */
  export interface IText extends IBase {
    /** Discriminator of a text mark. */
    type: "text";

    /** Its anchor point in frame units. */
    points: [IAutoMovieDesignPoint];

    /** The non-blank literal text read. */
    text: string;
  }

  /** A level marker at one point. */
  export interface ILevelMarker extends IBase {
    /** Discriminator of a level-marker mark. */
    type: "level-marker";

    /** Its anchor point in frame units. */
    points: [IAutoMovieDesignPoint];

    /** The non-blank literal level label read. */
    text: string;
  }
}
