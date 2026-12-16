import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { detachArchetypeContacts } from "../model-assembly/detachArchetypeContacts";
import { refuseArchetypeAffordance } from "../model-assembly/refuseArchetypeAffordance";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { ICarSnapshot } from "./ICarSnapshot";
import type { SedanBinding } from "./SedanBinding";
import { prepareSedan } from "./prepareSedan";

/** Select one rest contact. A miss lists alternatives in the direct model's order. */
export function readSedanContact(
  snapshot: ICarSnapshot,
  id: Car.Affordance,
): AutoMovieArchetype.IAdmission<Car.IOutputs["affordance"]> {
  const binding: SedanBinding = prepareSedan(snapshot, "contact");
  function group(): Car.IOutputs["affordance"][] {
    if (id === "bonnet" || id === "bonnetGrip") return binding.read("bonnetContacts");
    if (id === "boot" || id === "bootGrip" || id === "load") return binding.read("bootContacts");
    if (id === "wheel" || id === "rightSteeringGrip") return binding.read("steeringContacts");
    if (id === "accelerator" || id === "driverLeftRest" ||
      id === "passengerLeftRest" || id === "passengerRightRest")
      return binding.read("pedalContacts");
    if (id === "driverSeat" || id === "driverSeatBack" ||
      id === "passengerSeat" || id === "passengerSeatBack" ||
      id === "rearSeat" || id === "rearSeatBack")
      return binding.read("seatContacts");
    // The caller handles wheel stations directly. Door contacts include
    // openings and sills, and a non-sedan selector falls through to refusal.
    return binding.read("doorContacts");
  }
  const contact: Car.IOutputs["affordance"] | undefined = group().find((value) => value.id === id);
  if (contact !== undefined) {
    const value: Car.IOutputs["affordance"] = {
      ...contact,
      frame: AutoMovieArchetypeFrame.move(AutoMovieArchetypeFrame.STILL, contact.frame),
    };
    detachArchetypeContacts([value]);
    return { success: true, value };
  }
  return refuseArchetypeAffordance("car", "sedan", id, [
    ...binding.read("bonnetContacts").map((a) => a.id),
    ...binding.read("bootContacts").map((a) => a.id),
    ...CAR_WHEEL_SOURCE.flatMap(({ contacts }) => contacts),
    ...binding.read("doorContacts").map((a) => a.id),
    ...binding.read("seatContacts").map((a) => a.id),
    ...binding.read("steeringContacts").map((a) => a.id),
    ...binding.read("pedalContacts").map((a) => a.id),
  ]);
}
