import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";

export function contactPhysicalDisturbanceForm(foot: AutoMovieCorePhysicalDisturbanceForm.Foot): AutoMovieCorePhysicalSupportSpanContacts.IContact {
  return { bone: foot.bone, points: outlinePhysicalDisturbanceForm(foot) };
}
