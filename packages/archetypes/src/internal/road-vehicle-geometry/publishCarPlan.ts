import { AutoMovieCorePhysicalHullFaces } from "@automovie/core";
import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeBuilderParts } from "../model-assembly/IArchetypeBuilderParts";
import { buildArchetypeModel } from "../model-assembly/buildArchetypeModel";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import { prepareArchetypeShapes } from "../path-clearance/prepareArchetypeShapes";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { CarPlanBinding } from "./CarPlanBinding";
import type { ICarSnapshot } from "./ICarSnapshot";
import { prepareCarPlan } from "./prepareCarPlan";

/**
 * Publish fresh geometry and mass records. The model constructor already
 * detaches placements, colours and nested contact fields. Each bonnet mesh
 * must still be the geometry of its own copied cell.
 */
export function publishCarPlan(
  snapshot: ICarSnapshot,
  id: string | undefined,
): Car.IOutputs["model"] {
  const binding: CarPlanBinding = prepareCarPlan(snapshot, "model");
  const inventory: IArchetypeBuilderParts = binding.read("inventory");
  const { properties, masses } = snapshot.mass = binding.read("mass");
  const cells: IArchetypeBuilderParts["cells"] = new Map();
  const parts: IAutoMovieModelPart[] = inventory.parts.map((part) => {
    const { geometry } = part;
    if (geometry.type === "primitive")
      return { ...part, geometry: { ...geometry, shape: { ...geometry.shape } } };
    const cell: AutoMovieArchetypeConvexCell.ICell | undefined = inventory.cells.get(part.id);
    if (cell === undefined || cell.geometry !== geometry)
      throw new Error(`car.parts.${part.id}: missing convex cell`);
    const { mesh } = cell.geometry;
    const copy: AutoMovieArchetypeConvexCell.ICell = {
      ...cell,
      points: cell.points.map((point) => ({ ...point })),
      centroid: { ...cell.centroid },
      unit: { ...cell.unit },
      inertiaRotation: { ...cell.inertiaRotation },
      geometry: {
        type: "mesh",
        mesh: {
          ...mesh,
          positions: mesh.positions.slice(),
          normals: mesh.normals?.slice() ?? null,
          uvs: mesh.uvs?.slice() ?? null,
          indices: mesh.indices?.slice() ?? null,
        },
      },
      ...(cell.hull === undefined ? {} : { hull: AutoMovieCorePhysicalHullFaces.copyHull(cell.hull) }),
    };
    cells.set(part.id, copy);
    return { ...part, geometry: copy.geometry };
  });
  const tyre: IArchetypeCylinderRim = binding.read("tyreRim");
  const rims: Map<string, IArchetypeCylinderRim> = new Map();
  for (const { station } of CAR_WHEEL_SOURCE)
    rims.set(`wheel-${station.name}`, tyre);
  rims.set("steering-rim", binding.read("steeringRim"));
  return buildArchetypeModel<Car.Affordance, Car.Dimension>(
    {
      name: snapshot.car.kind,
      material: "composite",
      acoustic: "metal",
      id,
      draw: snapshot.car.draw,
    },
    { ...inventory, parts, cells },
    binding.read("contacts"),
    [],
    [],
    undefined,
    properties.mass,
    { rests: "rubber", ground: "asphalt" },
    {
      masses: { ...masses },
      properties: {
        mass: properties.mass,
        centerOfMass: { ...properties.centerOfMass },
        inertia: { ...properties.inertia },
      },
    },
    prepareArchetypeShapes(parts, cells, rims),
    binding.read("articulation"),
  );
}
