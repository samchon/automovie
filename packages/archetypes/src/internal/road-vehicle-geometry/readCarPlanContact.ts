import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { detachArchetypeContacts } from "../model-assembly/detachArchetypeContacts";
import { refuseArchetypeAffordance } from "../model-assembly/refuseArchetypeAffordance";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { CarPlanBinding } from "./CarPlanBinding";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";
import type { ICarSnapshot } from "./ICarSnapshot";
import { prepareCarPlan } from "./prepareCarPlan";

/** Select one rest contact. A miss lists alternatives in the direct model's order. */
export function readCarPlanContact(
  snapshot: ICarSnapshot,
  id: Car.Affordance,
): AutoMovieArchetype.IAdmission<Car.IOutputs["affordance"]> {
  function group(): Extract<keyof ICarPlanOutputs, `${string}Contacts`> {
    if (id === "bonnet" || id === "bonnetGrip") return "bonnetContacts";
    if (id === "boot" || id === "bootGrip" || id === "load" || id === "tailgate" || id === "tailgateGrip" ||
      id === "bed" || id === "cargo" || id === "cargoLeftDoor" || id === "cargoRightDoor" ||
      id === "cargoLeftDoorHandle" || id === "cargoRightDoorHandle") return "rearContacts";
    if (id === "wheel" || id === "rightSteeringGrip") return "steeringContacts";
    if (id === "accelerator" || id === "driverLeftRest" ||
      id === "passengerLeftRest" || id === "passengerRightRest")
      return "pedalContacts";
    if (id === "driverSeat" || id === "driverSeatBack" ||
      id === "passengerSeat" || id === "passengerSeatBack" ||
      id === "rearSeat" || id === "rearSeatBack")
      return "seatContacts";
    // The caller handles wheel stations directly. Door contacts include
    // openings and sills, and an unsupported selector falls through to refusal.
    return "doorContacts";
  }
  const key: ReturnType<typeof group> = group();
  const previous: CarPlanBinding | undefined = snapshot.plan;
  let binding: CarPlanBinding = prepareCarPlan(snapshot, "contact", key);
  const contact: Car.IOutputs["affordance"] | undefined = binding.read(key).find(
    (value) => value.id === id,
  );
  if (contact !== undefined) {
    const value: Car.IOutputs["affordance"] = {
      ...contact,
      frame: AutoMovieArchetypeFrame.move(
        AutoMovieArchetypeFrame.STILL,
        contact.frame,
      ),
    };
    detachArchetypeContacts([value]);
    return { success: true, value };
  }
  // Enumerating alternatives may fill unrelated groups. Never extend a borrowed view.
  if (binding === previous) binding = prepareCarPlan(snapshot, "contact");
  return refuseArchetypeAffordance("car", snapshot.car.kind, id, [
    ...binding.read("bonnetContacts").map((a) => a.id),
    ...binding.read("rearContacts").map((a) => a.id),
    ...CAR_WHEEL_SOURCE.flatMap(({ contacts }) => contacts),
    ...binding.read("doorContacts").map((a) => a.id),
    ...binding.read("seatContacts").map((a) => a.id),
    ...binding.read("steeringContacts").map((a) => a.id),
    ...binding.read("pedalContacts").map((a) => a.id),
  ]);
}
