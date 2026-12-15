import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type {
  prepareFitPhysicalCoupledTargetGroup,
} from "../physical-contact-tracking/prepareFitPhysicalCoupledTargetGroup";
import type {
  IBindPhysicalKinematicFrameBody,
} from "./IBindPhysicalKinematicFrameBody";

export interface IBindPhysicalKinematicFrameGroup {
  group: IAutoMovieCorePhysicalBinding.ICoupledTargetGroup;
  refused: boolean;
  fit: ReturnType<typeof prepareFitPhysicalCoupledTargetGroup> | undefined;
  members: readonly IBindPhysicalKinematicFrameBody[];
}
