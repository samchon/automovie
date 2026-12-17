import type { PhysicalContactBindingAdmissionAdmit } from "./PhysicalContactBindingAdmissionAdmit";
import type { PhysicalContactBindingAdmissionBody } from "./PhysicalContactBindingAdmissionBody";
import type { PhysicalContactBindingAdmissionProfiles } from "./PhysicalContactBindingAdmissionProfiles";

export interface IPhysicalContactBindingAdmissionSceneAdmission {
  readonly profiles: PhysicalContactBindingAdmissionProfiles;
  readonly repeated: boolean;
  forBody(
    body: PhysicalContactBindingAdmissionBody,
    relationships?: boolean,
  ): PhysicalContactBindingAdmissionAdmit;
}
