import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeSite } from "../../core/AutoMovieArchetypeSite";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { CAR_WHEEL_CONTACTS } from "./CAR_WHEEL_CONTACTS";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import type { ICarWheelStation } from "./ICarWheelStation";
import { buildCarArchetype } from "./buildCarArchetype";
import { demandCarWheelContact } from "./demandCarWheelContact";

/**
 * Read a declared road-wheel contact from the shared wheel source and lazily
 * demanded layout. Other body features and the whole model publish directly,
 * reusing the same layout.
 */
export function readCarOutput<K extends keyof Car.IOutputs>(
  candidate: ICarSnapshot,
  fields: ICarDraw["fields"],
  request: Car.IRequest<K>,
  publication?: () => Car.IOutputs["model"],
): AutoMovieArchetype.IAdmission<Car.IOutputs[K]> {
  const car: ICarDraw = candidate.car;
  function model(): Car.IOutputs["model"] {
    return publication === undefined ? buildCarArchetype(car, fields.id, candidate) : publication();
  }
  function mass(): NonNullable<ICarSnapshot["mass"]> {
    if (candidate.mass === undefined) {
      const { properties, masses } = model();
      candidate.mass = { properties, masses };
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
    if (station === undefined) {
      const result: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> = model().affordanceResult(id);
      return result.success ? { success: true, value: { ...result.value, id } } : result;
    }
    return { success: true, value: demandCarWheelContact(car.d, candidate, station, id, geometryOnly) };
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
