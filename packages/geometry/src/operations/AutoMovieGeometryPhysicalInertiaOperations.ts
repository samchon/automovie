import { preparePhysicalInertiaSpin as internalPreparePhysicalInertiaSpin } from "../internal/physical-inertia/preparePhysicalInertiaSpin";
import { preparePhysicalInertiaTensor as internalPreparePhysicalInertiaTensor } from "../internal/physical-inertia/preparePhysicalInertiaTensor";

/** Shared physical inertia operations. */
export namespace AutoMovieGeometryPhysicalInertiaOperations {
  export const preparePhysicalInertiaSpin = internalPreparePhysicalInertiaSpin;
  export const preparePhysicalInertiaTensor = internalPreparePhysicalInertiaTensor;
}
