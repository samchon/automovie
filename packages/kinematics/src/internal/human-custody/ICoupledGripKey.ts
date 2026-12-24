import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface ICoupledGripKey {
  readonly time: number;
  readonly actor: Reader.ISubject;
  /** Rigid prop placement at this key (composes prop-local attachment into world space). */
  readonly place: (attachment: Frame) => Frame;
  /** When set, the wrist is constrained to this carry socket instead of place(attachment). */
  readonly carrySocket?: Frame;
  /** Optional bounded downstream contact spin stage coupled into the same solve. */
  readonly spin?: {
    readonly stage?: object;
    readonly from: number;
    readonly to: number;
    readonly bias: number;
    readonly poses: (degrees: number) => readonly Frame[];
  };
  /** Optional bounded shaft-opening inclination interval coupled into the same solve. */
  readonly opening?: {
    readonly stage?: object;
    readonly minDeg: number;
    readonly maxDeg: number;
    readonly posesAt: (inclinationDeg: number) => readonly Frame[];
  };
}
