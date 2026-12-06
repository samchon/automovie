import type { IRoundContact } from "../physical-pair-contact/IRoundContact";
import type { IShapeContact } from "../physical-pair-contact/IShapeContact";

export interface ICompliantShape {
  round: (() => IRoundContact) | undefined;
  convex: (() => IShapeContact) | undefined;
}
