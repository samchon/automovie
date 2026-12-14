import type { IAutoMovieVector3 } from "@automovie/interface";

/** A fixed planar or circular-disc target face an arrow can strike and stick in. */
export interface IArcheryFlightPlaneTarget {
  /** Discriminant for planar target faces. */
  readonly kind: "plane";

  /** Identifier reported on impact. */
  readonly id: string;

  /** A point on the target plane (or the disc's centre), world metres. */
  readonly point: IAutoMovieVector3;

  /** Outward normal pointing toward the approaching arrow; any nonzero length. */
  readonly normal: IAutoMovieVector3;

  /** Optional circular disc radius in metres; unbounded plane when omitted. */
  readonly radius?: number;
}
