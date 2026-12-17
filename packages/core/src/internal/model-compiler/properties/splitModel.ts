import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieBodyContact,
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solve3 } from "../../physical-joint-targets/solve3";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../../rotation/quaternion/multiply";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelBody } from "../IModelBody";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelError } from "../createModelError";
import { createModelPrimitive } from "../shapes/createModelPrimitive";
import { combineModelBodies } from "./combineModelBodies";

/**
 * Break a compiled model at rest into its declared fragments and what is left.
 *
 * The whole model takes the hit's momentum as one body at rest, as
 * `btRigidBody::applyImpulse` of Bullet `d3afe76132`
 * (`src/BulletDynamics/Dynamics/btRigidBody.h`) gives it. Every piece, what is
 * left among them, then leaves with that body's linear and angular velocity, as
 * `btFractureDynamicsWorld::breakDisconnectedParts`
 * (`examples/FractureDemo/btFractureDynamicsWorld.cpp`) sets them. No piece
 * breaks again.
 *
 * A joint leaves with a fragment that takes all its parts, and a site with the
 * one that names it, holds its material or takes the joint it rides. A joint
 * that loses some of its parts keeps the others.
 *
 * @returns `null` for a hit below the fracture energy or a model that does not
 *   break, or the findings on the hit.
 */
export function splitModel(
  model: IAutoMovieCompiledModel,
  hit: IAutoMovieCompiledModel.IHit,
): IAutoMovieResult<
  IAutoMovieCompiledModel.ISplit | null,
  IAutoMovieArchetypeError,
  null
> {
  const errors: IAutoMovieArchetypeError[] = [];
  if (!(hit.energy >= 0 && hit.energy < Infinity))
    errors.push(
      createModelError({
        kind: "parameter",
        archetype: model.archetype,
        axis: "energy",
        value: hit.energy,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "J" },
        reason: "a hit's kinetic energy is negative or not finite",
        fix: "give a finite energy of at least 0",
      }),
    );
  if (
    ![hit.momentum.x, hit.momentum.y, hit.momentum.z].every(Number.isFinite)
  )
    errors.push(
      createModelError({
        kind: "parameter",
        archetype: model.archetype,
        axis: "momentum",
        value: hit.momentum,
        reason: "a hit's momentum is not finite",
        fix: "give a finite momentum in the model's space",
      }),
    );
  if (
    hit.at !== undefined &&
    ![hit.at.x, hit.at.y, hit.at.z].every(Number.isFinite)
  )
    errors.push(
      createModelError({
        kind: "parameter",
        archetype: model.archetype,
        axis: "at",
        value: hit.at,
        reason: "the point a hit strikes is not finite",
        fix: "give a finite point in the model's space, or none",
      }),
    );
  if (errors.length !== 0) return { success: false, value: null, errors };
  const threshold: number | undefined = model.contact?.fracture;
  if (
    threshold === undefined ||
    model.fractures.length === 0 ||
    hit.energy < threshold
  )
    return { success: true, value: null };

  const owners: ReadonlyMap<string, string> = new Map(
    model.fractures.flatMap(
      ({ id, parts }: IAutoMovieCompiledModel.IFragment) =>
        parts.map((part: string): [string, string] => [part, id]),
    ),
  );
  const weights: Map<string | null, number> = new Map();
  for (const { id } of model.parts) {
    const owner: string | null = owners.get(id) ?? null;
    weights.set(owner, (weights.get(owner) ?? 0) + (model.masses[id] ?? 0));
  }
  for (const [owner, weight] of weights)
    if (!(weight > 0))
      errors.push(
        createModelError({
          kind: "parameter",
          archetype: model.archetype,
          axis: owner ?? model.id,
          value: weight,
          reason:
            owner === null
              ? "what its fragments leave has no mass"
              : `the fragment "${owner}" has no mass`,
          fix: "give each piece a part with mass",
        }),
      );
  if (errors.length !== 0) return { success: false, value: null, errors };
  const holders: ReadonlyMap<string, string | null> = assignContacts(
    model,
    owners,
  );
  const leaving: { id: string; model: IAutoMovieCompiledModel }[] =
    model.fractures.map(({ id }: IAutoMovieCompiledModel.IFragment) => ({
      id,
      model: pieceModel(
        model,
        `${model.id}/${id}`,
        (part: string): boolean => owners.get(part) === id,
        (contact: string): boolean => holders.get(contact) === id,
      ),
    }));
  const { velocity, angularVelocity, energy: needed }: IMotion = strike(
    model.properties!,
    hit,
  );
  if (hit.energy < needed)
    return {
      success: false,
      value: null,
      errors: [
        createModelError({
          kind: "parameter",
          archetype: model.archetype,
          axis: "energy",
          value: hit.energy,
          feasible: {
            kind: "range",
            minimum: needed,
            maximum: null,
            unit: "J",
          },
          reason:
            "the model's motion after the hit needs more kinetic energy than the hit has",
          fix: "give an energy and a momentum that one body can have",
        }),
      ],
    };
  return {
    success: true,
    value: {
      remainder: model.parts.every(({ id }: IAutoMovieModelPart) =>
        owners.has(id),
      )
        ? null
        : pieceModel(
            model,
            model.id,
            (part: string): boolean => !owners.has(part),
            (contact: string): boolean => holders.get(contact) === null,
          ),
      fragments: leaving,
      velocity,
      angularVelocity,
    },
  };
}

/** A body's motion and its kinetic energy, joules. */
interface IMotion {
  readonly velocity: IAutoMovieVector3;
  readonly angularVelocity: IAutoMovieVector3;
  readonly energy: number;
}

/** The motion a hit's momentum gives a free body at rest. */
function strike(
  { mass, centerOfMass, inertia }: IAutoMovieCompiledModel.IMassProperties,
  { momentum, at }: IAutoMovieCompiledModel.IHit,
): IMotion {
  const velocity: IAutoMovieVector3 = scale(momentum, 1 / mass);
  const turn: IAutoMovieVector3 = cross(
    subtract(at ?? centerOfMass, centerOfMass),
    momentum,
  );
  // A body of solids turns heavily about every axis, so the system is regular.
  const angularVelocity: IAutoMovieVector3 = solve3(
    [
      [inertia.xx, inertia.xy, inertia.xz],
      [inertia.xy, inertia.yy, inertia.yz],
      [inertia.xz, inertia.yz, inertia.zz],
    ],
    turn,
  )!;
  return {
    velocity,
    angularVelocity,
    energy: (dot(momentum, velocity) + dot(turn, angularVelocity)) / 2,
  };
}

/** The fragment each joint and site leaves with, or `null` for none. */
function assignContacts(
  model: IAutoMovieCompiledModel,
  owners: ReadonlyMap<string, string>,
): ReadonlyMap<string, string | null> {
  const known: Map<string, string | null> = new Map(
    model.fractures.flatMap(
      ({ id, affordances }: IAutoMovieCompiledModel.IFragment) =>
        (affordances ?? []).map((site: string): [string, string] => [site, id]),
    ),
  );
  const contacts: ReadonlyMap<string, IAutoMovieAffordance> = new Map(
    model.affordances.map(
      (contact: IAutoMovieAffordance): [string, IAutoMovieAffordance] => [
        contact.id,
        contact,
      ],
    ),
  );
  function find(contact: IAutoMovieAffordance): string | null {
    const stated: string | null | undefined = known.get(contact.id);
    if (stated !== undefined) return stated;
    const parts: readonly string[] = contact.parts ?? [];
    let holder: string | null = null;
    if (parts.length !== 0) {
      const first: string | undefined = owners.get(parts[0]!);
      if (
        first !== undefined &&
        parts.every((part: string): boolean => owners.get(part) === first)
      )
        holder = first;
    } else if (contact.materialPart !== undefined)
      holder = owners.get(contact.materialPart) ?? null;
    else {
      const carrier: string | undefined = contact.rides ?? contact.follows?.id;
      if (carrier !== undefined) holder = find(contacts.get(carrier)!);
    }
    known.set(contact.id, holder);
    return holder;
  }
  for (const contact of model.affordances) find(contact);
  return known;
}

/** The model made of some of the parts, joints and sites. */
function pieceModel(
  model: IAutoMovieCompiledModel,
  id: string,
  keeps: (part: string) => boolean,
  holds: (contact: string) => boolean,
): IAutoMovieCompiledModel {
  const parts: IAutoMovieModelPart[] = model.parts.filter(
    (part: IAutoMovieModelPart): boolean => keeps(part.id),
  );
  const bodies: IModelBody[] = parts.flatMap(
    (part: IAutoMovieModelPart): IModelBody[] => bodyOf(model, part),
  );
  let mass: number = 0;
  for (const body of bodies) mass += body.mass;
  const { fracture: _, ...contact }: IAutoMovieBodyContact = model.contact!;
  function own<T>(table: Readonly<Record<string, T>>): Record<string, T> {
    return Object.fromEntries(
      Object.entries(table).filter(([part]: [string, T]) => keeps(part)),
    );
  }
  return {
    ...model,
    id,
    parts,
    cells: new Map([...model.cells].filter(([part]) => keeps(part))),
    affordances: model.affordances
      .filter((affordance: IAutoMovieAffordance): boolean =>
        holds(affordance.id),
      )
      .map(
        (affordance: IAutoMovieAffordance): IAutoMovieAffordance =>
          detach(affordance, keeps, holds),
      ),
    // The whole model's links and masses are not a piece's.
    entity: null,
    properties: combineModelBodies(bodies, mass),
    masses: own(model.masses),
    surfaces: own(model.surfaces),
    contact,
    fractures: [],
    spans: model.spans.filter(
      ({ id: line, from, to }: IAutoMovieCompiledModel.ILine): boolean =>
        keeps(line) &&
        [from, to].every((end: IAutoMovieCompiledModel.ILineEnd): boolean =>
          end.type === "part"
            ? end.part === null || keeps(end.part)
            : holds(end.affordance),
        ),
    ),
  };
}

/** A part's mass in the model, or none for a weightless one. */
function bodyOf(
  model: IAutoMovieCompiledModel,
  part: IAutoMovieModelPart,
): IModelBody[] {
  const mass: number = model.masses[part.id] ?? 0;
  if (mass === 0) return [];
  const cell: IAutoMovieCompiledModel.ICell | undefined = model.cells.get(
    part.id,
  );
  // A drawn part without a cell weighs nothing, so this is a primitive.
  const solid =
    cell ??
    createModelPrimitive(
      (
        part.geometry as unknown as {
          shape: Parameters<typeof createModelPrimitive>[0];
        }
      ).shape,
    );
  const frame: IAutoMovieRigidTransform = {
    position: part.transform?.translation ?? MODEL_ORIGIN.position,
    rotation: part.transform?.rotation ?? MODEL_ORIGIN.rotation,
  };
  return [
    {
      id: part.id,
      mass,
      centerOfMass: preparePoint(frame)(solid.centroid),
      inertia: scale(solid.unit, mass),
      inertiaRotation: multiply(frame.rotation, solid.inertiaRotation),
    },
  ];
}

/** A joint or site without what stays with another piece. */
function detach(
  affordance: IAutoMovieAffordance,
  keeps: (part: string) => boolean,
  holds: (contact: string) => boolean,
): IAutoMovieAffordance {
  const own: IAutoMovieAffordance = { ...affordance };
  if (own.parts !== undefined) own.parts = own.parts.filter(keeps);
  if (own.rides !== undefined && !holds(own.rides)) delete own.rides;
  if (own.follows !== undefined && !holds(own.follows.id)) delete own.follows;
  if (own.materialPart !== undefined && !keeps(own.materialPart))
    delete own.materialPart;
  for (const field of ["footrests", "handholds"] as const)
    if (own[field] !== undefined)
      own[field] = Object.fromEntries(
        Object.entries(own[field]).filter(([, id]) => holds(id)),
      );
  return own;
}
