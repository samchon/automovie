import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartUse } from "@automovie/interface";

import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Where the bars of a standing four-legged animal lie, metres and degrees. */
export interface IQuadrupedFigure {
  /** Offset relations shared by the skeleton and its fittings. */
  readonly directions: IQuadrupedFigure.IBars;

  /** Local draws that consume the animal's resolved sizes and directions. */
  readonly fittings: Pick<IAutoMoviePartUse, "draw" | "bindings">[];

  /** Height at the withers. */
  readonly withers: IStandingBodies.Measure;

  /** Height of the back. */
  readonly back: IStandingBodies.Measure;

  /** The trunk and the hindquarters. */
  readonly barrel: IQuadrupedFigure.IBarrel;

  /** The saddle's middle ahead of the middle of the trunk. */
  readonly saddle: IStandingBodies.Measure;

  /** From the median plane to each limb's plane. */
  readonly track: IStandingBodies.Measure;

  /** The withers' ball. */
  readonly hump: IStandingBodies.Measure;

  /** The neck's root over the floor, in the plane of the shoulder joints. */
  readonly neckRoot: IStandingBodies.Measure;
  readonly neck: IQuadrupedFigure.IBar;
  readonly head: IQuadrupedFigure.IBar;

  /** Each of the tail's three bars. */
  readonly tail: IQuadrupedFigure.IBar;

  /** The tail's root behind the hip joints and above the barrel's axis. */
  readonly dock: Readonly<Record<"behind" | "above", IStandingBodies.Measure>>;

  /** The shoulder blade from the point it turns about to the shoulder joint. */
  readonly scapula: IQuadrupedFigure.IBar;
  readonly fore: IQuadrupedFigure.ILimb;
  readonly hind: IQuadrupedFigure.ILimb;
}

export namespace IQuadrupedFigure {
  export interface IBars {
    readonly units: Record<string, AutoMovieModelUnit>;
    readonly bindings: Record<string, IStandingBodies.Measure>;
    readonly laws: Record<string, IAutoMovieModelDeclaration.IMeasure>;
  }

  /** A round bar from joint to joint. */
  export interface IBar {
    /** Degrees from straight up toward the front; 180 hangs down. */
    readonly lean: IStandingBodies.Measure;
    readonly length: IStandingBodies.Measure;
    readonly radius: IStandingBodies.Measure;
  }

  /** An upright oval that runs from the hip joints to the shoulder joints. */
  export interface IBarrel {
    /** Half width. */
    readonly across: IStandingBodies.Measure;

    /** Half depth. */
    readonly along: IStandingBodies.Measure;

    /** The compiler selects the straight spans from the two stated proportions. */
    readonly wide: IAutoMovieModelDeclaration.IExpression<never>;
    readonly deep: IAutoMovieModelDeclaration.IExpression<never>;

    /** Radius and straight half spans shared by the trunk, hindquarters and fitted bands. */
    readonly radius: IStandingBodies.Measure;
    readonly level: IStandingBodies.Measure;
    readonly upright: IStandingBodies.Measure;

    /** Its axis over the floor. */
    readonly axis: IStandingBodies.Measure;

    /** From the hip joints to the shoulder joints. */
    readonly trunk: IStandingBodies.Measure;

    /** From the hip joints back to the point of buttock. */
    readonly rump: IStandingBodies.Measure;
  }

  /** One limb of a pair. */
  export interface ILimb {
    /** Its uppermost joint over the floor. */
    readonly height: IStandingBodies.Measure;

    /** Its four bars from the top down. */
    readonly bars: readonly [IBar, IBar, IBar, IBar];

    /**
     * The side of the digit's flat end that meets the floor, `1` for its back rim, `-1` for
     * its front rim and `0` where it stands level.
     */
    readonly rim: IStandingBodies.Measure;
  }
}
