import type { IJacobianCoupling } from "./IJacobianCoupling";

export interface IJacobianProps {
  /** Each driven index occurs once. Driver indices are independent. */
  couplings?: readonly IJacobianCoupling[];
}
