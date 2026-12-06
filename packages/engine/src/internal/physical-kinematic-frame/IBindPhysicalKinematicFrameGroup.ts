import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import type {
  prepareFitPhysicalCoupledTargetGroup,
} from "../physical-contact-tracking/prepareFitPhysicalCoupledTargetGroup";
import type {
  IBindPhysicalKinematicFrameBody,
} from "./IBindPhysicalKinematicFrameBody";

export interface IBindPhysicalKinematicFrameGroup {
  group: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup;
  refused: boolean;
  fit: ReturnType<typeof prepareFitPhysicalCoupledTargetGroup> | undefined;
  members: readonly IBindPhysicalKinematicFrameBody[];
}
