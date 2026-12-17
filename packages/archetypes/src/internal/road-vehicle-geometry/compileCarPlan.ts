import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { prepareModelArticulation } from "../articulated-placement/prepareModelArticulation";
import type { IArchetypeBuilderParts } from "../model-assembly/IArchetypeBuilderParts";
import type { IArchetypeInventory } from "../model-assembly/IArchetypeInventory";
import type { IArchetypeOperation } from "../model-assembly/IArchetypeOperation";
import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import { captureArchetypeInventory } from "../model-assembly/captureArchetypeInventory";
import { compileArchetypePlan } from "../model-assembly/compileArchetypePlan";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import { MASS_BASIS } from "../physical-properties/MASS_BASIS";
import { normalizationArchetypeMassArithmetic } from "../physical-properties/normalizationArchetypeMassArithmetic";
import { preparePlacedArchetypeSolids } from "../physical-properties/preparePlacedArchetypeSolids";
import { principalArchetypeAxes } from "../physical-properties/principalArchetypeAxes";
import { vectorMeanArchetypeMassArithmetic } from "../physical-properties/vectorMeanArchetypeMassArithmetic";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { ICarPlanInputs } from "./ICarPlanInputs";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";
import type { ICarPlanParts } from "./ICarPlanParts";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import { buildCarRear } from "./buildCarRear";
import { carFirewall } from "./carFirewall";
import { demandCarWheelContact } from "./demandCarWheelContact";
import { doorsCarCabin } from "./doorsCarCabin";
import { frontCarBody } from "./frontCarBody";
import { layoutCarCabin } from "./layoutCarCabin";
import { mergeCarParts } from "./mergeCarParts";
import { pedalsCarCabin } from "./pedalsCarCabin";
import { resolveCarMasses } from "./resolveCarMasses";
import { roofCarBody } from "./roofCarBody";
import { seatsCarCabin } from "./seatsCarCabin";
import { steeringCarCabin } from "./steeringCarCabin";
import { wheelsCarBody } from "./wheelsCarBody";

/**
 * Capture one body layout after its catalogue draw. The capture
 * builder needs the producer name for diagnostics and never draws or publishes.
 * Each binding owns its results. Travel changes leave rest solids intact.
 */
export function compileCarPlan(
  kind: Car.Kind,
): IArchetypePlan<ICarPlanInputs, ICarPlanOutputs> {
  const draw: AutoMovieArchetypeDrawSession<Car.Dimension> =
    new AutoMovieArchetypeDrawSession("car", CAR_RECIPE_UNITS, undefined);
  function capture(
    emit: (
      builder: AutoMovieArchetypeBuilder<Car.Affordance, Car.Dimension>,
    ) => void,
  ): IArchetypeInventory<Car.Affordance> {
    return captureArchetypeInventory<Car.Affordance, Car.Dimension>(
      { name: kind, material: "composite", acoustic: "metal", draw },
      emit,
    );
  }
  function parts(
    emit: (
      builder: AutoMovieArchetypeBuilder<Car.Affordance, Car.Dimension>,
    ) => void,
  ): ICarPlanParts {
    const { inventory } = capture(emit);
    const solids: IPlacedArchetypeSolid[] = preparePlacedArchetypeSolids(
      inventory.parts,
      inventory.density,
      inventory.shares,
      inventory.cells,
      undefined,
      true,
    );
    if (solids.length !== inventory.parts.length)
      throw new Error("car.parts: expected every part to be a closed solid");
    return { ...inventory, solids };
  }
  function rim(
    group: IArchetypeBuilderParts,
    id: string,
  ): IArchetypeCylinderRim {
    const geometry: IArchetypeBuilderParts["parts"][number]["geometry"] | undefined =
      group.parts.find((part) => part.id === id)?.geometry;
    if (geometry?.type !== "primitive" || geometry.shape.type !== "cylinder")
      throw new Error(`car.rim: expected a cylinder at ${id}`);
    return { radius: geometry.shape.radius, height: geometry.shape.height };
  }
  const solids = [
    "front",
    "roof",
    "rearBody",
    "wheels",
    "doors",
    "seats",
    "steering",
    "pedals",
  ] as const;
  const bases: IArchetypeOperation<ICarPlanInputs, ICarPlanOutputs>[] = solids.map(
    (group): IArchetypeOperation<ICarPlanInputs, ICarPlanOutputs> => ({
      id: `${group}Axes`,
      source: `car.${group}.principalAxes`,
      unit: "unit vector",
      frame: "model",
      inputs: [],
      dependencies: [group],
      evaluate: (_, read) =>
        read(group).solids.map(({ rotation }) =>
          rotation === undefined ? MASS_BASIS : principalArchetypeAxes(rotation),
        ),
    }),
  );
  const groups = [
    "bonnetContacts",
    "rearContacts",
    "wheelContacts",
    "doorContacts",
    "seatContacts",
    "steeringContacts",
    "pedalContacts",
  ] as const;
  return compileArchetypePlan<ICarPlanInputs, ICarPlanOutputs>([
    {
      id: "firewall", source: "carFirewall", unit: "m", frame: "model",
      inputs: ["door"], dependencies: [],
      evaluate: (d) => carFirewall(kind, d.door),
    },
    {
      id: "cabin", source: "layoutCarCabin", unit: "m, degrees", frame: "model",
      inputs: ["floor", kind === "pickup" ? "back" : "pillar", "side", "seatHeight"], dependencies: [],
      evaluate: (d) => layoutCarCabin(kind, d.side, d, d),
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
          d, kind, half: d.half, top: d.top, back: d.back, belt: d.belt, firewall: read("firewall"),
        })),
    },
    {
      id: "rearBody", source: "buildCarRear.parts", unit: "m", frame: "model",
      inputs: kind === "van"
        ? ["width", "half", "back", "rear", "floor", "belt", "top", "side", "pillar", "cargoFloor", "sideDoorWidth"]
        : kind === "pickup"
          ? ["width", "back", "rear", "floor", "belt", "top", "bedLength", "bedWidth", "bedFloor"]
          : ["width", "half", "back", "rear", "floor", kind === "sedan" ? "belt" : "top"], dependencies: [],
      evaluate: (d) => parts((builder) =>
        buildCarRear(builder, d, "parts")),
    },
    {
      id: "wheels", source: "wheelsCarBody.parts", unit: "m", frame: "model",
      inputs: ["half", "width", "wheelbase", "wheelDiameter", "centres"], dependencies: [],
      evaluate: (d) => parts((builder) =>
        wheelsCarBody(builder, { d, half: d.half }, { centres: d.centres }, false)),
    },
    {
      id: "doors", source: "doorsCarCabin.parts", unit: "m", frame: "model",
      inputs: ["side", "half", "door", "pillar", "back", "belt", "floor", "top", "window", "sideDoorWidth", "sideDoorHeight"], dependencies: [],
      evaluate: (d) => parts((builder) => doorsCarCabin(builder, d, "parts")),
    },
    {
      id: "seats", source: "seatsCarCabin.parts", unit: "m", frame: "model",
      inputs: ["width"], dependencies: ["cabin"],
      evaluate: (d, read) => parts((builder) =>
        seatsCarCabin(builder, { ...read("cabin"), d, kind }, "parts")),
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
      id: "inventory", source: "mergeCarParts", unit: "m", frame: "model",
      inputs: [], dependencies: solids,
      evaluate: (_, read) => mergeCarParts(solids.map((key) => read(key))),
    },
    {
      id: "weights", source: "car.solids", unit: "relative", frame: "scalar",
      inputs: [], dependencies: ["inventory"],
      evaluate: (_, read) => read("inventory").solids.map((solid) => solid.share),
    },
    {
      id: "normalization", source: "car.weights", unit: "relative", frame: "scalar",
      inputs: [], dependencies: ["weights"],
      unchanged: (before, after) => {
        const prior: readonly number[] = before("weights");
        const next: readonly number[] = after("weights");
        return prior.length === next.length &&
          prior.every((weight, i) => Object.is(weight, next[i]));
      },
      evaluate: (_, read) => normalizationArchetypeMassArithmetic(read("weights")),
    },
    {
      id: "centre", source: "car.centerOfMass", unit: "m", frame: "model",
      inputs: [], dependencies: ["inventory", "weights"],
      evaluate: (_, read) => vectorMeanArchetypeMassArithmetic(
        read("inventory").solids.map((solid) => solid.centre), read("weights"),
      ),
    },
    ...bases,
    {
      id: "axes", source: "car.principalAxes", unit: "unit vector", frame: "model",
      inputs: [], dependencies: bases.map(({ id }) => id),
      evaluate: (_, read) => solids.flatMap((group) => read(`${group}Axes`)),
    },
    {
      id: "mass", source: "resolveCarMasses", unit: "kg, m, kg m^2", frame: "model",
      inputs: ["mass"], dependencies: ["inventory", "normalization", "centre", "axes"],
      evaluate: (d, read) => resolveCarMasses(
        read("inventory"), d.mass!, read("normalization"), read("centre"), read("axes"),
      ),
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
      id: "rearContacts", source: "buildCarRear.contacts", unit: "m, degrees", frame: "model",
      inputs: kind === "van"
        ? ["width", "back", "rear", "belt", "top", "pillar", "cargoFloor"]
        : kind === "pickup"
          ? ["back", "rear", "belt", "bedLength", "bedWidth", "bedFloor"]
          : ["width", "back", "rear", kind === "sedan" ? "belt" : "top", "floor", "bootSwing"], dependencies: [],
      evaluate: (d) => capture((builder) =>
        buildCarRear(builder, d, "contacts")).affordances,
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
      id: "doorContacts", source: "doorsCarCabin.contacts", unit: "m, degrees", frame: "model",
      inputs: ["side", "half", "door", "pillar", "back", "belt", "floor", "window", "doorSwing", "sideDoorWidth", "sideDoorHeight"], dependencies: [],
      evaluate: (d) => capture((builder) => doorsCarCabin(builder, d, "contacts")).affordances,
    },
    {
      id: "seatContacts", source: "seatsCarCabin.contacts", unit: "m, degrees", frame: "model",
      inputs: ["width", "recline"], dependencies: ["cabin"],
      evaluate: (d, read) => capture((builder) =>
        seatsCarCabin(builder, { ...read("cabin"), d, kind }, "contacts")).affordances,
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
