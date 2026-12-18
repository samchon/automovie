import type {
  IAutoMovieGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import type { IModelSolid } from "./IModelSolid";

/** What a name stands for, once its part has a form. */
export interface IModelPartReading {
  /** The part or line of this model that holds it. */
  readonly member: IModelMember;

  /** Its frame in that part's. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its published ids. */
  readonly ids: readonly string[];

  /** Its solids, each with its frame in the named part's. */
  readonly solids: readonly (readonly [IModelSolid, IAutoMovieRigidTransform])[];

  /** Its drawn surfaces, each with its frame in the named part's. */
  readonly drawn: readonly (readonly [
    IAutoMovieGeometry,
    IAutoMovieRigidTransform,
  ])[];

  /** The surface stations are read on. */
  readonly surface: IModelForm["surface"];

  /** The length of a straight bar between its anchors, metres. */
  readonly run?: number | undefined;

  /** Computes the frame of a station on it, when its shape has its own. */
  readonly station?: IModelForm["station"] | undefined;

  /** Computes a limb of it, when it is an extrusion. */
  readonly limb?: IModelForm["limb"] | undefined;

  /** The limbs it grew, when it is a `growth`. */
  readonly growth?: IModelForm["growth"] | undefined;
}
