import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IAssemblyContactRelation } from "../model-assembly/IAssemblyContactRelation";
import { CAR_WHEEL_STATIONS } from "./CAR_WHEEL_STATIONS";

/** Vans and pickups carry the roof on their walls or cab partition. */
export function createCarContactRelations(): Readonly<Record<
  AutoMovieArchetypeCar.Kind, readonly IAssemblyContactRelation[]
>> {
  // Tyre rim hulls terminate at the inner hub face. Both tyre and pillar
  // measurements concern colliders, with no permitted penetration.
  function join(a: string, b: string): IAssemblyContactRelation {
    return { a, b, surface: "collider", type: "join", inset: 0 };
  }
  function clearance(a: string, b: string): IAssemblyContactRelation {
    return {
      a: `wheel-${a}`,
      b: `wheel-${b}`,
      surface: "collider",
      type: "clearance",
      minimum: 0,
    };
  }
  const open: readonly IAssemblyContactRelation[] = [
    ...CAR_WHEEL_STATIONS.map(({ name }): IAssemblyContactRelation =>
      join(`wheel-${name}`, `hub-${name}`)),
    clearance("front-left", "front-right"),
    clearance("rear-left", "rear-right"),
    clearance("front-left", "rear-left"),
    clearance("front-right", "rear-right"),
    join("roof", "pillar-front-left"),
    join("roof", "pillar-front-right"),
  ];
  const closed: readonly IAssemblyContactRelation[] = [
    ...open,
    join("roof", "pillar-rear-left"),
    join("roof", "pillar-rear-right"),
  ];
  return { sedan: closed, hatchback: closed, van: open, pickup: open };
}
