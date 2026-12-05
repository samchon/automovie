import type {
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { PHYSICAL_TARGET_LIMITS } from "../physical-simulation/PHYSICAL_TARGET_LIMITS";
import { isPhysicalActuatorChain } from "./isPhysicalActuatorChain";
import { physicalSupportIdentity } from "../physical-balance/physicalSupportIdentity";
import { preparePhysicalContactTargetBones } from "./preparePhysicalContactTargetBones";

/**
 * Index the scene once and prepare only the bodies whose target rows an owner
 * admits. Binding receivers retain first-match lookup; point bounds retain
 * the original last profile for a repeated ID.
 */
export function preparePhysicalContactBindingAdmission(
  bodies: readonly Body[],
): ISceneAdmission {
  const receivers: Map<string, Body> = new Map();
  for (const body of bodies)
    if (!receivers.has(body.id)) receivers.set(body.id, body);
  const profiles: Profiles = Object.fromEntries(
    bodies.map((body: Body): [string, IAutoMoviePhysicalProfile] => [
      body.id,
      body.profile,
    ]),
  );
  const prepared: Map<Body, Admit> = new Map();
  return {
    profiles,
    repeated: receivers.size !== bodies.length,
    forBody(body: Body, relationships?: boolean): Admit {
      const existing: Admit | undefined = prepared.get(body);
      if (existing !== undefined) return existing;
      const needed: boolean =
        relationships ?? body.targets.some(hasRelationships);
      const admit: Admit = prepareBody(body, needed, receivers, profiles);
      prepared.set(body, admit);
      return admit;
    },
  };
}

/**
 * Fix the witness and coordinate budgets before sampling individual targets.
 * Preserve validation order when a budget's preparation itself cannot finish.
 */
function prepareBody(
  body: Body,
  relationships: boolean,
  receivers: ReadonlyMap<string, Body>,
  profiles: Profiles,
): Admit {
  const hasSelf: boolean = !!body.selfAvoidance;
  const budgeted: boolean = hasSelf || relationships;
  let fixedRows: (() => number) | undefined = budgeted
    ? deferred(() => witnessRows(body, hasSelf))
    : undefined;
  let coordinates: Coordinates | undefined = budgeted
    ? prepareCoordinates(body, hasSelf)
    : undefined;
  const maximum: number = body.maximumBindings ?? 16;
  return (authoredBindings, authoredBounds): void => {
    const bindings: IAutoMoviePhysicalContactBinding[] = authoredBindings ?? [];
    const pointBounds: IAutoMoviePhysicalPointBound[] = authoredBounds ?? [];
    if (bindings.length + pointBounds.length > maximum)
      throw new Error(body.id + ": invalid contact binding budget");

    const ids: string[] = [];
    for (const binding of bindings) {
      const receiver: Body | undefined = receivers.get(binding.target.body);
      const source: IAutoMoviePhysicalShape | undefined = collider(
        body.profile,
        binding.source.bone,
        binding.source.shape,
      );
      const target: IAutoMoviePhysicalShape | undefined =
        receiver === undefined
          ? undefined
          : collider(
              receiver.profile,
              binding.target.bone,
              binding.target.shape,
            );
      const compression: number =
        allowance(body.profile, source) +
        (receiver ? allowance(receiver.profile, target) : 0);
      if (
        !binding.id.trim() ||
        ids.includes(binding.id) ||
        !receiver ||
        !source ||
        !target ||
        binding.weight < 0 ||
        binding.weight > 1 ||
        binding.compression < 0 ||
        binding.compression > compression ||
        (binding.kind === "separate" && binding.compression !== 0) ||
        binding.iterations < 1 ||
        binding.iterations > 32 ||
        binding.tolerance <= 0 ||
        !isPhysicalActuatorChain(
          body.profile,
          binding.chain,
          binding.source.bone,
        ) ||
        (receiver === body && binding.source.bone === binding.target.bone)
      )
        throw new Error(body.id + ": invalid contact binding " + binding.id);
      ids.push(binding.id);
      if (
        binding.target.normal !== undefined &&
        (Math.hypot(
          binding.target.normal.x,
          binding.target.normal.y,
          binding.target.normal.z,
        ) === 0 ||
          binding.kind !== "contact")
      )
        throw new Error(body.id + ": invalid contact binding surface normal");
    }
    AutoMovieEnginePhysics.admitPhysicalPointBounds(
      profiles,
      body.id,
      pointBounds,
      ids,
    );
    if (!hasSelf && bindings.length + pointBounds.length === 0) return;
    // A live coupled member may supply rows not present in its stored targets.
    fixedRows ??= deferred(() => witnessRows(body, hasSelf));
    coordinates ??= prepareCoordinates(body, hasSelf);

    const rows: number =
      fixedRows() +
      bindings.reduce(
        (sum: number, binding: IAutoMoviePhysicalContactBinding): number =>
          sum + (binding.kind === "contact" ? 3 : 1),
        0,
      ) +
      pointBounds.reduce(
        (sum: number, bound: IAutoMoviePhysicalPointBound): number =>
          sum +
          Number(bound.minimum !== undefined) +
          Number(bound.maximum !== undefined),
        0,
      );
    if (rows > PHYSICAL_TARGET_LIMITS.rows)
      throw new Error(body.id + ": contact target residual budget exceeded");
    if (coordinates(bindings, pointBounds) > PHYSICAL_TARGET_LIMITS.coordinates)
      throw new Error(body.id + ": contact target coordinate budget exceeded");
  };
}

function hasRelationships(target: Target): boolean {
  return !!(target?.bindings?.length || target?.pointBounds?.length);
}

/**
 * Keep the same first matching bone, collider and material within each profile.
 */
function collider(
  profile: IAutoMoviePhysicalProfile,
  bone: string,
  id: string,
): IAutoMoviePhysicalShape | undefined {
  return profile.segments
    .find((segment) => segment.bone === bone)
    ?.shapes.find((shape) => shape.id === id);
}

function allowance(
  profile: IAutoMoviePhysicalProfile,
  shape: IAutoMoviePhysicalShape | undefined,
): number {
  const material: IAutoMoviePhysicalMaterial | undefined =
    profile.materials.find((item) => item.id === shape?.material);
  return material && material.compliance > 0
    ? (material.maximumCompression ?? 0)
    : 0;
}

function witnessRows(body: Body, hasSelf: boolean): number {
  const shapes: string[] = body.profile.segments.flatMap((segment) =>
    segment.shapes.map(() => segment.bone),
  );
  let rows: number = shapes.length;
  if (hasSelf)
    for (let i: number = 0; i < shapes.length; i++)
      for (let j: number = i + 1; j < shapes.length; j++)
        if (
          !AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(
            body.profile,
            shapes[i]!,
            shapes[j]!,
          )
        )
          rows++;

  const seen: Set<string> = new Set();
  const limbs = [body.balance?.pattern, body.supportTracking?.pattern].flatMap(
    (pattern) => (pattern === undefined ? [] : pattern.limbs),
  );
  for (const limb of limbs) {
    const identity: string = physicalSupportIdentity(limb);
    if (seen.has(identity)) continue;
    seen.add(identity);
    rows += 4 + (limb.floorPoints?.length ?? 0);
  }
  return rows;
}

/**
 * A row selects the chains that can move its relationships. Their joint-axis
 * counts are fixed, and self-avoidance selects all of them unconditionally.
 */
function prepareCoordinates(body: Body, hasSelf: boolean): Coordinates {
  const joints = deferred(() =>
    body.profile.joints.map((joint) => ({
      child: joint.child,
      count: deferred(
        () => joint.axes.filter((axis) => axis.maximum > axis.minimum).length,
      ),
    })),
  );
  if (hasSelf) {
    const total: () => number = deferred(() =>
      joints().reduce((sum, joint) => sum + joint.count(), 0),
    );
    return total;
  }
  const bonesOf: ReturnType<typeof preparePhysicalContactTargetBones> =
    preparePhysicalContactTargetBones(body.profile, undefined);
  return (bindings, pointBounds): number => {
    const bones: readonly string[] = bonesOf({ bindings, pointBounds });
    return joints().reduce(
      (sum, joint) => sum + (bones.includes(joint.child) ? joint.count() : 0),
      0,
    );
  };
}

/**
 * Retain a preparation failure for the original admission checkpoint.
 */
function deferred<T>(prepare: () => T): () => T {
  try {
    const result: T = prepare();
    return (): T => result;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

type Body = IAutoMoviePhysicalSimulationInput.IBody;
type Target = IAutoMoviePhysicalSimulationInput.ITarget;
type Profiles = Readonly<Record<string, IAutoMoviePhysicalProfile>>;
type Coordinates = (
  bindings: IAutoMoviePhysicalContactBinding[],
  pointBounds: IAutoMoviePhysicalPointBound[],
) => number;
type Admit = (
  bindings: IAutoMoviePhysicalContactBinding[] | undefined,
  pointBounds?: IAutoMoviePhysicalPointBound[],
) => void;

interface ISceneAdmission {
  readonly profiles: Profiles;
  readonly repeated: boolean;
  forBody(body: Body, relationships?: boolean): Admit;
}
