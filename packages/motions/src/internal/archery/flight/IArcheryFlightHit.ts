import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The recorded target impact where a flying arrow embeds and comes to rest. */
export interface IArcheryFlightHit {
  /** Identifier of the struck target or `"ground"`. */
  readonly id: string;

  /** Film second of first tip contact. */
  readonly time: number;

  /** Elapsed seconds since release at first tip contact. */
  readonly elapsed: number;

  /** Tip contact point on the target surface, world metres. */
  readonly point: Readonly<IAutoMovieVector3>;

  /** Outward unit normal of the struck surface at the contact point. */
  readonly normal: Readonly<IAutoMovieVector3>;

  /** Incoming tip velocity at contact, world metres per second. */
  readonly velocity: Readonly<IAutoMovieVector3>;

  /** Final root (nock) transform held at rest after embedding. */
  readonly embedded: Readonly<IAutoMovieRigidTransform>;
}
