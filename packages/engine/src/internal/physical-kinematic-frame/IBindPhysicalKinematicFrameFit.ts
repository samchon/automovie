import type {
  prepareFitPhysicalCoupledTargetGroup,
} from "../physical-contact-tracking/prepareFitPhysicalCoupledTargetGroup";

/** One admitted coupled group's fit of one frame. */
export type IBindPhysicalKinematicFrameFit = ReturnType<
  ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>
>;
