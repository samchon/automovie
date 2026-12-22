import type {
  AutoMovieHumanLimb,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** One unbroken contact of a body part, on the film's clock. */
export interface IBearing {
  readonly grip?: boolean;
  readonly round?: boolean;
  readonly material?: Reader.IContact["material"];
  readonly pivot?: boolean;
  readonly site: string;
  readonly part: Reader.IContact["part"];
  readonly limb?: AutoMovieHumanLimb;
  readonly region?: Reader.IContact["region"];
  readonly inherited?: Reader.IContact;

  /** Whether the declaration gives its turn about the support's normal. */
  readonly headed?: boolean;

  /** Where it bears on a support that moves. */
  readonly carried?: (second: number, left: boolean) => Frame;

  /** Metres that the part rises on its way here from its last contact. */
  lift?: number;

  /** The second on its way here from its last contact at which it is lifted most. */
  readonly apex?: number;
  readonly start: number;
  end: number;

  /** The contact's frame, +Y out of the support. Absent while the pose decides it. */
  frame?: Frame;
  support?: Reader.IContact["support"];
  socket?: Vector;
  goal?: Frame;
}
