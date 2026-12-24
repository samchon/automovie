import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";

/** One second at which a body presses the ground or leaves it. */
export interface IImprintEvent {
  /** Film second. */
  readonly time: number;

  /** Number of the contact. */
  readonly contact: number;

  /** The body where it presses; null as it leaves. */
  readonly surface: AutoMovieGeometryGroundImprint.ISurface | null;
}
