import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { preparePhysicalSwingReferenceHang } from "../physical-span/preparePhysicalSwingReferenceHang";
import type { preparePhysicalSupportFootprint } from "./preparePhysicalSupportFootprint";
import type { preparePhysicalSupportGrounded } from "./preparePhysicalSupportGrounded";

/** A sensed limb's bodies, readers and carried mass. */
export interface IPhysicalBalanceSenseLimb {
  bone: string;
  carriers: readonly string[];
  rigid: AutoMovieEngineXpbdBody | undefined;
  endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  footprint: ReturnType<typeof preparePhysicalSupportFootprint>;
  grounded: ReturnType<typeof preparePhysicalSupportGrounded>;
  vertices: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3)[];
  hang: ReturnType<typeof preparePhysicalSwingReferenceHang>;
  mass: number;
}
