import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";

/** Prepare the index of a reference's form in force at a time. */
export function preparePhysicalDisturbanceFormIndex(
  reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
): (
  t: number,
) => number {
  const after: (t: number) => number =
    prepareFirstAfter(
      reference.length,
      (index: number): number => reference[index]!.start,
    );
  return (t: number): number => Math.max(0, after(t) - 1);
}
