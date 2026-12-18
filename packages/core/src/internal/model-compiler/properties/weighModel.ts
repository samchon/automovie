import type {
  IAutoMovieModelPhysics,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../../rotation/quaternion/multiply";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelBody } from "../IModelBody";
import type { IModelContext } from "../IModelContext";
import type { IModelMember } from "../IModelMember";
import type { IModelWeight } from "../IModelWeight";
import { attemptModel } from "../attemptModel";
import { placeModelAnchor } from "../placeModelAnchor";
import { publishModelIds } from "../publishModelIds";
import type { IModelLoad } from "./IModelLoad";
import { combineModelBodies } from "./combineModelBodies";
import type { IModelBalance } from "./IModelBalance";
import { divideModelMass } from "./divideModelMass";
import { likenModelLoads } from "./likenModelLoads";
import { nameModelSolids } from "./nameModelSolids";
import { readModelLoad } from "./readModelLoad";
import { shareModelLoads } from "./shareModelLoads";
import { totalModelMass } from "./totalModelMass";

/**
 * Divide the declared mass over the placed parts and combine it.
 *
 * Every part is a uniform solid, so its mass divides over its cells by volume.
 * A nested model's bodies keep their masses and add to the total.
 *
 * @returns `null` for a drawn-only model, or when a finding was added.
 */
export function weighModel(context: IModelContext): IModelWeight | null {
  const { physics } = context.declaration;
  if (physics === null) return null;
  const members: IModelMember[] = [...context.members.values()];
  const loads: IModelLoad[] = [];
  for (const member of members)
    attemptModel(
      context,
      "parameter",
      member.id,
      member.element ?? member.line,
      (): void => {
        loads.push(readModelLoad(member, physics.density !== undefined));
      },
    );
  if (loads.length !== members.length) return null;
  let weight: IModelWeight | null = null;
  attemptModel(
    context,
    "parameter",
    "mass",
    physics.mass ?? physics.massPer ?? physics.density ?? null,
    (): void => {
      weight = combine(context, members, loads, physics);
    },
  );
  return weight;
}

function combine(
  context: IModelContext,
  members: readonly IModelMember[],
  loads: readonly IModelLoad[],
  physics: IAutoMovieModelPhysics,
): IModelWeight {
  const nested: IModelBody[] = members.flatMap(moveBodies);
  const kilograms: Map<string, number> = divide(
    context,
    loads,
    nested,
    physics,
  );
  let own: number = physics.mass ?? 0;
  if (physics.mass === undefined)
    for (const mass of kilograms.values()) own += mass;

  const masses: Record<string, number> = {};
  const bodies: IModelBody[] = [];
  for (const [i, member] of members.entries()) {
    const ids: string[] = publishModelIds(member);
    const inner: Readonly<Record<string, number>> | undefined =
      member.form!.nested?.model.masses;
    if (inner !== undefined) {
      for (const [id, mass] of Object.entries(inner))
        masses[`${member.id}/${id}`] = mass;
      continue;
    }
    const { solids, volume }: IModelLoad = loads[i]!;
    for (const [k, id] of ids.entries()) {
      const placed: IModelLoad.ISolid | undefined = solids[k];
      const mass: number =
        placed === undefined
          ? 0
          : kilograms.get(member.id)! * (placed.solid.volume / volume);
      masses[id] = mass;
      if (placed !== undefined && mass > 0)
        bodies.push({
          id,
          mass,
          centerOfMass: placed.centre,
          inertia: scale(placed.solid.unit, mass),
          inertiaRotation: placed.rotation,
        });
    }
  }
  bodies.push(...nested);

  let mass: number = own;
  for (const body of nested) mass += body.mass;
  return { own, masses, bodies, properties: combineModelBodies(bodies, mass) };
}

/**
 * Kilograms of each declared part and line.
 *
 * An absolute density weighs each by its volume, as `Shape.compute_mass` of
 * build123d `fce780c8c0` (`src/build123d/topology/shape_core.py`) does.
 */
function divide(
  context: IModelContext,
  loads: readonly IModelLoad[],
  nested: readonly IModelBody[],
  physics: IAutoMovieModelPhysics,
): Map<string, number> {
  const { mass, massPer, density, balance, shares = [] } = physics;
  if (
    [mass, massPer, density].filter((value) => value !== undefined).length > 1
  )
    throw new Error("its physics states one of mass, massPer and density");
  const weighed: readonly IModelLoad[] = likenModelLoads(
    shareModelLoads(context, loads, shares),
  );
  if (density !== undefined) {
    if (shares.some(({ share }): boolean => share !== undefined))
      throw new Error(
        "an absolute density has no total for its parts to take a share of",
      );
    if (!(density > 0 && density < Infinity))
      throw new Error(`its density of ${density} is not positive and finite`);
    if (balance !== undefined)
      throw new Error(
        "an absolute density already fixes every part's mass, so a balance cannot",
      );
    return new Map(
      weighed.map((load: IModelLoad): [string, number] => [
        load.id,
        load.mass ?? load.weight * density,
      ]),
    );
  }
  return divideModelMass(
    weighed,
    totalModelMass(context, weighed, physics),
    balance === undefined ? null : readBalance(context, nested, balance),
  );
}

function readBalance(
  context: IModelContext,
  nested: readonly IModelBody[],
  { at, against }: IAutoMovieModelPhysics.IBalance,
): IModelBalance {
  const names: ReadonlySet<string> = nameModelSolids(
    context,
    against,
    "its balance",
  );
  const plane: IAutoMovieRigidTransform = placeModelAnchor(context, at);
  const normal: IAutoMovieVector3 = rotateVector(plane.rotation, UP);
  function distance(point: IAutoMovieVector3): number {
    return dot(subtract(point, plane.position), normal);
  }
  let moment: number = 0;
  for (const body of nested) moment += body.mass * distance(body.centerOfMass);
  return { against: names, distance, moment };
}

/** A nested model's bodies in the enclosing model. */
function moveBodies(member: IModelMember): IModelBody[] {
  const frame: IAutoMovieRigidTransform = member.frame!;
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(frame);
  return (member.form!.nested?.bodies ?? []).map(
    (body: IModelBody): IModelBody => ({
      ...body,
      id: `${member.id}/${body.id}`,
      centerOfMass: place(body.centerOfMass),
      inertiaRotation: multiply(frame.rotation, body.inertiaRotation),
    }),
  );
}
