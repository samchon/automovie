import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";

export function contactPhysicalDisturbanceForm(foot: AutoMovieEnginePhysicalDisturbanceForm.Foot): AutoMovieEnginePhysicalSupportSpanContacts.IContact {
  return { bone: foot.bone, points: outlinePhysicalDisturbanceForm(foot) };
}
