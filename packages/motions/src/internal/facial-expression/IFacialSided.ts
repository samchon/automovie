import type { AutoMovieFacialControlChannel } from "@automovie/interface";

/**
 * The channels of a face that differs between its two sides, by their names
 * without the side.
 */
export interface IFacialSided {
  /** Weights on the leading side, such as `mouthSmile`. */
  readonly leading: Side;

  /** Weights on the other side. */
  readonly following: Side;

  /** Weights of channels that have no side, such as `mouthClose`. */
  readonly central: Readonly<Partial<Record<
    Exclude<AutoMovieFacialControlChannel, `${string}Left` | `${string}Right`>, number
  >>>;
}

/** The names of paired channels without their side, such as `mouthSmile`. */
type Stem<Channel> = Channel extends `${infer Name}Left` ? Name : never;

/** Weights of paired channels on one side of the face. */
type Side = Readonly<Partial<Record<Stem<AutoMovieFacialControlChannel>, number>>>;
