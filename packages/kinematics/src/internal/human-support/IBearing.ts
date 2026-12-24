import type {
  AutoMovieHumanLimb,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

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
  lift?: number;
  readonly start: number;
  end: number;
  frame?: Frame;
  support?: Reader.IContact["support"];
  socket?: Vector;
  goal?: Frame;
}
