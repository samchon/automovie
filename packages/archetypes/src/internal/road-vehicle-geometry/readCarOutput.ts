import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeSite } from "../../core/AutoMovieArchetypeSite";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { CAR_DOOR_CONTACTS } from "./CAR_DOOR_CONTACTS";
import { CAR_WHEEL_CONTACTS } from "./CAR_WHEEL_CONTACTS";
import type { ICarDoorStation } from "./ICarDoorStation";
import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";
import type { ICarSnapshot } from "./ICarSnapshot";
import type { ICarWheelStation } from "./ICarWheelStation";
import { buildCarArchetype } from "./buildCarArchetype";
import { carDoorHandle } from "./carDoorHandle";
import { carDoorHinge } from "./carDoorHinge";
import { carDoorStation } from "./carDoorStation";
import { demandCarWheelContact } from "./demandCarWheelContact";
import { layoutCarShell } from "./layoutCarShell";
import { prepareSedan } from "./prepareSedan";
import { publishSedan } from "./publishSedan";
import { readSedanContact } from "./readSedanContact";

/**
 * Read a road wheel, hinged door or handle from its declared layout.
 * Sedans read other contacts and mass from the admitted recipe. The remaining
 * body layouts use their direct model for these requests.
 */
export function readCarOutput<K extends keyof Car.IOutputs>(
  candidate: ICarSnapshot,
  fields: ICarDraw["fields"],
  request: Car.IRequest<K>,
  publication?: () => Car.IOutputs["model"],
): AutoMovieArchetype.IAdmission<Car.IOutputs[K]> {
  const car: ICarDraw = candidate.car;
  function model(): Car.IOutputs["model"] {
    if (car.kind === "sedan") return publishSedan(candidate, fields.id);
    return publication === undefined ? buildCarArchetype(car, fields.id, candidate) : publication();
  }
  function mass(): NonNullable<ICarSnapshot["mass"]> {
    if (candidate.mass === undefined) {
      if (car.kind === "sedan")
        candidate.mass = prepareSedan(candidate, "mass").read("mass");
      else {
        const { properties, masses } = model();
        candidate.mass = { properties, masses };
      }
    }
    return candidate.mass;
  }
  function properties(): Car.IOutputs["properties"] {
    const value: Car.IOutputs["properties"] = mass().properties;
    return {
      mass: value.mass,
      centerOfMass: { ...value.centerOfMass },
      inertia: { ...value.inertia },
    };
  }
  function contact(
    id: Car.Affordance,
    geometryOnly: boolean,
  ): AutoMovieArchetype.IAdmission<Car.IOutputs["affordance"]> {
    const station: ICarWheelStation | undefined = CAR_WHEEL_CONTACTS.get(id);
    if (station !== undefined)
      return { success: true, value: demandCarWheelContact(car.d, candidate, station, id, geometryOnly) };
    const role: ICarDoorStation["role"] | undefined = CAR_DOOR_CONTACTS.get(id);
    if (role !== undefined) {
      const shell: ICarShell = candidate.shell ??= layoutCarShell(car.kind, car.d);
      const door: ICarDoorStation | undefined = carDoorStation(shell, car.kind, car.side, role);
      if (door !== undefined) {
        const x: number = door.sign * shell.half;
        return {
          success: true,
          value: id === `${role}Door`
            ? carDoorHinge(role, door.sign, x, (shell.belt + shell.floor) / 2, door.hinge, car.d.doorSwing!)
            : carDoorHandle(role, door.sign, x, shell.belt, door.end),
        };
      }
    }
    if (car.kind === "sedan") return readSedanContact(candidate, id);
    const result: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> = model().affordanceResult(id);
    return result.success ? { success: true, value: { ...result.value, id } } : result;
  }
  const handlers: {
    [P in keyof Car.IOutputs]: (input: Car.IRequest<P>) =>
      AutoMovieArchetype.IAdmission<Car.IOutputs[P]>;
  } = {
    model: () => ({ success: true, value: model() }),
    totalMass: () => ({ success: true, value: car.d.mass! }),
    properties: () => ({ success: true, value: properties() }),
    centerOfMass: () => ({ success: true, value: { ...mass().properties.centerOfMass } }),
    partMass: ({ part }) => {
      const masses: NonNullable<ICarSnapshot["mass"]>["masses"] = mass().masses;
      return Object.hasOwn(masses, part)
        ? { success: true, value: masses[part]! }
        : refuseArchetypeVariant("car", "part", part, masses);
    },
    affordance: ({ id }) => contact(id, false),
    site: ({ id, u, v }) => {
      const result: ReturnType<typeof contact> = contact(id, true);
      return result.success ? AutoMovieArchetypeSite.at("car", result.value, u, v) : result;
    },
  };
  const type: K = request?.type;
  if (typeof type !== "string" || !Object.hasOwn(handlers, type))
    return refuseArchetypeVariant("car", "request.type", type, handlers);
  return handlers[type](request);
}
