import type {
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieRigChannel,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { Fixture } from "./Fixture";
import type { M } from "./M";
import type { Member } from "./Member";
import type { Place } from "./Place";

/** Whole part declaration accepted by this module's builder. */
export interface Mechanism {
  readonly members: Readonly<Record<string, Member>> & { readonly body: Member };
  readonly base?: Place;
  readonly fixtures?: Readonly<Record<string, Fixture>>;
  readonly channels?: readonly IAutoMovieRigChannel[];
  readonly couplings?: readonly (IAutoMovieRigCoupling | IAutoMovieRigCouplingSum)[];
  readonly pairs?: readonly (readonly [string, string])[];
  readonly opposed?: readonly string[];
  readonly offsets?: Readonly<Record<string, number>>;
  readonly guides?: IAutoMoviePartAssembly["guides"];
  readonly totalKg?: M;
  readonly draw?: IAutoMovieModelDraw;
  readonly groups?: IAutoMoviePartAssembly["groups"];
  readonly outputs?: IAutoMoviePartAssembly["outputs"];
  readonly lines?: IAutoMoviePartAssembly["lines"];
  readonly lights?: IAutoMoviePartAssembly["lights"];
  readonly ground?: IAutoMoviePartAssembly["ground"];
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  readonly counts?: unknown;
}
