import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeSite } from "../../core/AutoMovieArchetypeSite";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { prepareProjectionArticulation } from "../articulated-placement/prepareProjectionArticulation";
import type { ArchetypePartMassReader } from "../model-assembly/ArchetypePartMassReader";
import { ratioArchetypeMassArithmetic } from "../physical-properties/ratioArchetypeMassArithmetic";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { CAR_DOOR_CONTACTS } from "./CAR_DOOR_CONTACTS";
import { CAR_WHEEL_CONTACTS } from "./CAR_WHEEL_CONTACTS";
import type { CarPlanBinding } from "./CarPlanBinding";
import type { ICarDoorStation } from "./ICarDoorStation";
import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";
import type { ICarSnapshot } from "./ICarSnapshot";
import type { ICarWheelStation } from "./ICarWheelStation";
import { carDoorHandle } from "./carDoorHandle";
import { carDoorHinge } from "./carDoorHinge";
import { carDoorStation } from "./carDoorStation";
import { demandCarWheelContact } from "./demandCarWheelContact";
import { layoutCarShell } from "./layoutCarShell";
import { prepareCarPlan } from "./prepareCarPlan";
import { publishCarPlan } from "./publishCarPlan";
import { readCarPlanContact } from "./readCarPlanContact";

/**
 * Read a road wheel, hinged door or handle from its declared layout.
 * Other contacts and mass read the admitted recipe without publishing a model.
 */
export function readCarOutput<K extends keyof Car.IOutputs>(
  candidate: ICarSnapshot,
  fields: ICarDraw["fields"],
  request: Car.IRequest<K>,
  partMass?: ArchetypePartMassReader,
): AutoMovieArchetype.IAdmission<Car.IOutputs[K]> {
  const car: ICarDraw = candidate.car;
  function selectedMass(part: string): AutoMovieArchetype.IAdmission<number> {
    const binding: CarPlanBinding = prepareCarPlan(
      candidate,
      "mass",
      "normalization",
    );
    const { parts } = binding.read("inventory");
    const index: number = parts.findIndex(({ id }) => id === part);
    if (index < 0)
      return refuseArchetypeVariant("car", "part", part, parts.map((
      { id },
    ) => id));
    const { scale, total } = binding.read("normalization");
    return {
      success: true,
      value: ratioArchetypeMassArithmetic(
        car.d.mass!,
        binding.read("weights")[index]!,
        scale,
        total,
      ),
    };
  }
  function mass(): NonNullable<ICarSnapshot["mass"]> {
    candidate.mass ??= prepareCarPlan(candidate, "mass").read("mass");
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
      const shell: ICarShell = candidate.shell ??=
        layoutCarShell(car.kind, car.d);
      const door: ICarDoorStation | undefined = carDoorStation(
        shell,
        car.kind,
        car.side,
        role,
      );
      if (door !== undefined) {
        const x: number = door.sign * shell.half;
        return {
          success: true,
          value: id === `${role}Door`
            ? carDoorHinge(
                role,
                door.sign,
                x,
                (shell.belt + shell.floor) / 2,
                door.hinge,
                car.d.doorSwing!,
              )
            : carDoorHandle(role, door.sign, x, shell.belt, door.end),
        };
      }
    }
    return readCarPlanContact(candidate, id);
  }
  const handlers: {
    [P in keyof Car.IOutputs]: (input: Car.IRequest<P>) =>
      AutoMovieArchetype.IAdmission<Car.IOutputs[P]>;
  } = {
    model: () => ({ success: true, value: publishCarPlan(candidate, fields.id) }),
    totalMass: () => ({ success: true, value: car.d.mass! }),
    properties: () => ({ success: true, value: properties() }),
    centerOfMass: () => {
      const centre: Car.IOutputs["centerOfMass"] = candidate.mass === undefined
        ? prepareCarPlan(candidate, "mass", "centre").read("centre")
        : mass().properties.centerOfMass;
      return { success: true, value: { ...centre } };
    },
    partMass: ({ part }) => {
      if (candidate.mass === undefined)
        return partMass === undefined ? selectedMass(part) : partMass(part, selectedMass);
      const masses: NonNullable<ICarSnapshot["mass"]>["masses"] = mass().masses;
      return Object.hasOwn(masses, part)
        ? { success: true, value: masses[part]! }
        : refuseArchetypeVariant("car", "part", part, masses);
    },
    affordance: ({ id }) => contact(id, false),
    projection: ({ state }) => {
      const travels = AutoMovieArchetypeArticulation.travels(state);
      const binding = prepareCarPlan(candidate, "projection", "articulation");
      const rules = binding.read("articulation");
      return prepareProjectionArticulation({ affordances: binding.read("contacts") }, rules)(travels);
    },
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
