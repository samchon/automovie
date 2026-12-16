import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { prepareModelArticulation } from "../articulated-placement/prepareModelArticulation";
import type { IArchetypeBuilderParts } from "../model-assembly/IArchetypeBuilderParts";
import type { IArchetypeInventory } from "../model-assembly/IArchetypeInventory";
import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import { captureArchetypeInventory } from "../model-assembly/captureArchetypeInventory";
import { compileArchetypePlan } from "../model-assembly/compileArchetypePlan";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import { preparePlacedArchetypeSolids } from "../physical-properties/preparePlacedArchetypeSolids";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import type { ISedanInputs } from "./ISedanInputs";
import type { ISedanOutputs } from "./ISedanOutputs";
import type { ISedanParts } from "./ISedanParts";
import { bootCarRear } from "./bootCarRear";
import { carFirewall } from "./carFirewall";
import { demandCarWheelContact } from "./demandCarWheelContact";
import { frontCarBody } from "./frontCarBody";
import { hingedCarDoors } from "./hingedCarDoors";
import { layoutCarCabin } from "./layoutCarCabin";
import { mergeSedanParts } from "./mergeSedanParts";
import { pedalsCarCabin } from "./pedalsCarCabin";
import { resolveSedanMasses } from "./resolveSedanMasses";
import { roofCarBody } from "./roofCarBody";
import { seatsCarCabin } from "./seatsCarCabin";
import { steeringCarCabin } from "./steeringCarCabin";
import { wheelsCarBody } from "./wheelsCarBody";

/**
 * Capture only known sedan recipes after their catalogue draw. The capture
 * builder needs the producer name for diagnostics and never draws or publishes.
 * Each binding owns its results. Travel changes leave rest solids intact.
 */
export function compileSedanPlan(): IArchetypePlan<ISedanInputs, ISedanOutputs> {
  const draw: AutoMovieArchetypeDrawSession<Car.Dimension> =
    new AutoMovieArchetypeDrawSession("car", CAR_RECIPE_UNITS, undefined);
  function capture(
    emit: (builder: AutoMovieArchetypeBuilder<Car.Affordance, Car.Dimension>) => void,
  ): IArchetypeInventory<Car.Affordance> {
    return captureArchetypeInventory<Car.Affordance, Car.Dimension>(
      { name: "sedan", material: "composite", acoustic: "metal", draw }, emit,
    );
  }
  function parts(
    emit: (builder: AutoMovieArchetypeBuilder<Car.Affordance, Car.Dimension>) => void,
  ): ISedanParts {
    const { inventory } = capture(emit);
    const solids: IPlacedArchetypeSolid[] = preparePlacedArchetypeSolids(
      inventory.parts, inventory.density, inventory.shares, inventory.cells,
    );
    if (solids.length !== inventory.parts.length)
      throw new Error("car.sedan.parts: expected every part to be a closed solid");
    return { ...inventory, solids };
  }
  function rim(group: IArchetypeBuilderParts, id: string): IArchetypeCylinderRim {
    const geometry: IArchetypeBuilderParts["parts"][number]["geometry"] | undefined =
      group.parts.find((part) => part.id === id)?.geometry;
    if (geometry?.type !== "primitive" || geometry.shape.type !== "cylinder")
      throw new Error(`car.sedan.rim: expected a cylinder at ${id}`);
    return { radius: geometry.shape.radius, height: geometry.shape.height };
  }
  const solids = ["front", "roof", "boot", "wheels", "doors", "seats", "steering", "pedals"] as const;
  const groups = [
    "bonnetContacts", "bootContacts", "wheelContacts", "doorContacts",
    "seatContacts", "steeringContacts", "pedalContacts",
  ] as const;
  return compileArchetypePlan<ISedanInputs, ISedanOutputs>([
    {
      id: "firewall", source: "carFirewall", unit: "m", frame: "model",
      inputs: ["door"], dependencies: [],
      evaluate: (d) => carFirewall("sedan", d.door),
    },
    {
      id: "cabin", source: "layoutCarCabin", unit: "m, degrees", frame: "model",
      inputs: ["floor", "pillar", "side", "seatHeight"], dependencies: [],
      evaluate: (d) => layoutCarCabin("sedan", d.side, d, d),
    },
    {
      id: "front", source: "frontCarBody.parts", unit: "m", frame: "model",
      inputs: ["width", "front", "rear", "floor", "belt"], dependencies: ["firewall"],
      evaluate: (d, read) => parts((builder) =>
        frontCarBody(builder, {
          d, front: d.front, rear: d.rear, floor: d.floor, belt: d.belt, firewall: read("firewall"),
        }, "parts")),
    },
    {
      id: "roof", source: "roofCarBody", unit: "m", frame: "model",
      inputs: ["width", "half", "top", "back", "belt"], dependencies: ["firewall"],
      evaluate: (d, read) => parts((builder) =>
        roofCarBody(builder, {
          d, kind: "sedan", half: d.half, top: d.top, back: d.back, belt: d.belt, firewall: read("firewall"),
        })),
    },
    {
      id: "boot", source: "bootCarRear.parts", unit: "m", frame: "model",
      inputs: ["width", "half", "back", "rear", "floor", "belt"], dependencies: [],
      evaluate: (d) => parts((builder) =>
        bootCarRear(builder, d, "parts")),
    },
    {
      id: "wheels", source: "wheelsCarBody.parts", unit: "m", frame: "model",
      inputs: ["half", "width", "wheelbase", "wheelDiameter", "centres"], dependencies: [],
      evaluate: (d) => parts((builder) =>
        wheelsCarBody(builder, { d, half: d.half }, { centres: d.centres }, false)),
    },
    {
      id: "doors", source: "hingedCarDoors.parts", unit: "m", frame: "model",
      inputs: ["side", "half", "door", "pillar", "back", "belt", "floor", "top", "window"], dependencies: [],
      evaluate: (d) => parts((builder) => hingedCarDoors(builder, d, "parts")),
    },
    {
      id: "seats", source: "seatsCarCabin.parts", unit: "m", frame: "model",
      inputs: ["width"], dependencies: ["cabin"],
      evaluate: (d, read) => parts((builder) =>
        seatsCarCabin(builder, { ...read("cabin"), d, kind: "sedan" }, "parts")),
    },
    {
      id: "steering", source: "steeringCarCabin.parts", unit: "m", frame: "model",
      inputs: ["steeringAngle", "steeringDiameter"], dependencies: ["cabin"],
      evaluate: (d, read) => parts((builder) =>
        steeringCarCabin(builder, { wheel: read("cabin").wheel, d }, "parts")),
    },
    {
      id: "pedals", source: "pedalsCarCabin.parts", unit: "m", frame: "model",
      inputs: ["floor"], dependencies: ["cabin"],
      evaluate: (d, read) => parts((builder) =>
        pedalsCarCabin(builder, { ...read("cabin"), d, floor: d.floor }, "parts")),
    },
    {
      id: "tyreRim", source: "wheelsCarBody.wheel-front-left", unit: "m", frame: "part",
      inputs: [], dependencies: ["wheels"],
      evaluate: (_, read) => rim(read("wheels"), "wheel-front-left"),
    },
    {
      id: "steeringRim", source: "steeringCarCabin.steering-rim", unit: "m", frame: "part",
      inputs: [], dependencies: ["steering"],
      evaluate: (_, read) => rim(read("steering"), "steering-rim"),
    },
    {
      id: "inventory", source: "mergeSedanParts", unit: "m", frame: "model",
      inputs: [], dependencies: solids,
      evaluate: (_, read) => mergeSedanParts(solids.map((key) => read(key))),
    },
    {
      id: "mass", source: "resolveSedanMasses", unit: "kg, m, kg m^2", frame: "model",
      inputs: ["mass"], dependencies: ["inventory"],
      evaluate: (d, read) => resolveSedanMasses(read("inventory"), d.mass!),
    },
    {
      id: "bonnetContacts", source: "frontCarBody.contacts", unit: "m, degrees", frame: "model",
      inputs: ["front", "belt", "bonnetSwing"], dependencies: ["firewall"],
      evaluate: (d, read) => capture((builder) =>
        frontCarBody(builder, {
          d, front: d.front, rear: d.rear, floor: d.floor, belt: d.belt, firewall: read("firewall"),
        }, "contacts")).affordances,
    },
    {
      id: "bootContacts", source: "bootCarRear.contacts", unit: "m, degrees", frame: "model",
      inputs: ["width", "back", "rear", "belt", "floor", "bootSwing"], dependencies: [],
      evaluate: (d) => capture((builder) =>
        bootCarRear(builder, d, "contacts")).affordances,
    },
    {
      id: "wheelContacts", source: "CAR_WHEEL_SOURCE.contacts", unit: "m, degrees", frame: "model",
      inputs: ["centres", "rows", "wheelbase", "width", "wheelDiameter", "steeringRatio", "lockTurns",
        "bumpTravel", "droopTravel"], dependencies: [],
      evaluate: (d) => {
        const facts: ICarWheelFacts = { centres: d.centres, rows: d.rows };
        return CAR_WHEEL_SOURCE.flatMap(({ station, contacts }) =>
          contacts.map((id) => demandCarWheelContact(d, facts, station, id, false)));
      },
    },
    {
      id: "doorContacts", source: "hingedCarDoors.contacts", unit: "m, degrees", frame: "model",
      inputs: ["side", "half", "door", "pillar", "back", "belt", "floor", "window", "doorSwing"], dependencies: [],
      evaluate: (d) => capture((builder) => hingedCarDoors(builder, d, "contacts")).affordances,
    },
    {
      id: "seatContacts", source: "seatsCarCabin.contacts", unit: "m, degrees", frame: "model",
      inputs: ["width", "recline"], dependencies: ["cabin"],
      evaluate: (d, read) => capture((builder) =>
        seatsCarCabin(builder, { ...read("cabin"), d, kind: "sedan" }, "contacts")).affordances,
    },
    {
      id: "steeringContacts", source: "steeringCarCabin.contacts", unit: "m, degrees", frame: "model",
      inputs: ["steeringAngle", "steeringDiameter", "lockTurns"], dependencies: ["cabin"],
      evaluate: (d, read) => capture((builder) =>
        steeringCarCabin(builder, { wheel: read("cabin").wheel, d }, "contacts")).affordances,
    },
    {
      id: "pedalContacts", source: "pedalsCarCabin.contacts", unit: "m", frame: "model",
      inputs: ["floor", "pedalTravel"], dependencies: ["cabin"],
      evaluate: (d, read) => capture((builder) =>
        pedalsCarCabin(builder, { ...read("cabin"), d, floor: d.floor }, "contacts")).affordances,
    },
    {
      id: "contacts", source: "buildCarArchetype.affordances", unit: "m, degrees", frame: "model",
      inputs: [], dependencies: groups,
      evaluate: (_, read) => groups.flatMap((key) => read(key)),
    },
    {
      id: "articulation", source: "prepareModelArticulation", unit: "m, degrees", frame: "model",
      inputs: [], dependencies: ["contacts"],
      evaluate: (_, read) => prepareModelArticulation("car", { affordances: read("contacts") }),
    },
  ]);
}
