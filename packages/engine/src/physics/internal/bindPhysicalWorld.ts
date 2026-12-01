import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalHullFaces } from "../AutoMovieEnginePhysicalHullFaces";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { samplePhysicalTarget } from "./samplePhysicalTarget";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Create the world's bodies, colliders and joints for every admitted body, or
 * reconnect a restored world's in creation order. A segment is dynamic when its
 * first target selects it, kinematic otherwise; it carries the profile's mass
 * properties. A compliant material's shape is a sensor with a solid inner core
 * eroded by its maximum compression. The floor is a stationary kinematic box
 * with friction 0.7.
 */
export function bindPhysicalWorld(
  world: AutoMovieEngineXpbdWorld,
  input: IAutoMoviePhysicalSimulationInput.IInput,
  restored: boolean,
): IAutoMovieEnginePhysicalBinding {
  const bound: IAutoMovieEnginePhysicalBinding = {
    profiles: Object.fromEntries(
      input.bodies.map(
        (
          body: IAutoMoviePhysicalSimulationInput.IBody,
        ): [string, IAutoMoviePhysicalProfile] => [body.id, body.profile],
      ),
    ),
    index: Object.fromEntries(
      input.bodies.map(
        (
          body: IAutoMoviePhysicalSimulationInput.IBody,
          index: number,
        ): [string, number] => [body.id, index],
      ),
    ),
    segments: [],
    joints: [],
    colliders: [],
    surfaces: [],
    released: input.bodies.map((): boolean => false),
    contactReleased: input.bodies.map((): boolean => false),
    settled: input.bodies.map((): undefined => undefined),
    still: input.bodies.map((): number => 0),
    dynamic: [],
    handoffs: input.bodies.map((): undefined => undefined),
    ownership: [],
    supportWrenches: [],
    spans: input.bodies.map((): undefined => undefined),
    planned: input.bodies.map((): undefined => undefined),
    supportPlanned: input.bodies.map((): undefined => undefined),
    contactTargets: input.bodies.map((): undefined => undefined),
    authoredTargets: input.bodies.map((): undefined => undefined),
    gravityOrder: [],
    order: [],
    jointByChild: [],
    descendants: [],
    posture: [],
    supportCoordinates: [],
  };
  const bodies: AutoMovieEngineXpbdBody[] = [];
  const colliders: AutoMovieEngineXpbdCollider[] = [];
  const joints: AutoMovieEngineXpbdJoint[] = [];
  if (restored) {
    bodies.push(...world.bodies);
    colliders.push(...world.colliders);
    joints.push(...world.joints);
  }
  let bi: number = 0;
  let ci: number = 0;
  let ji: number = 0;
  for (const body of input.bodies) {
    const local: Record<string, AutoMovieEngineXpbdBody> = Object.create(null);
    const dynamic: string[] = [];
    bound.segments.push(local);
    bound.dynamic.push(dynamic);
    const parents: Record<string, IAutoMoviePhysicalJoint> = Object.assign(
      Object.create(null),
      Object.fromEntries(
        body.profile.joints.map(
          (
            joint: IAutoMoviePhysicalJoint,
          ): [string, IAutoMoviePhysicalJoint] => [joint.child, joint],
        ),
      ),
    );
    bound.jointByChild.push(parents);
    for (const segment of body.profile.segments) {
      const target: IAutoMovieRigidTransform =
        body.targets[0]!.segments[segment.bone]!;
      const factor: number =
        body.mode.kind === "exaggerated" ? body.mode.gravity : 1;
      const selected: boolean =
        body.mode.kind !== "kinematic" &&
        (body.targets[0]!.dynamicSegments?.includes(segment.bone) ?? true);
      const rigid: AutoMovieEngineXpbdBody = restored
        ? bodies[bi++]!
        : world.createBody(selected, target, factor);
      if (!restored)
        rigid.setMass(
          segment.mass,
          segment.centerOfMass,
          segment.inertia,
          segment.inertiaRotation,
        );
      if (rigid.isDynamic() && !dynamic.includes(segment.bone))
        dynamic.push(segment.bone);
      if (!restored) {
        bound.ownership.push({
          body: body.id,
          bone: segment.bone,
          seconds: 0,
          kind: selected ? "dynamic" : "authored",
        });
        if (!selected || body.targets[0]!.dynamicSegments !== undefined) {
          const sampled: IAutoMovieSamplePhysicalTarget.IResult =
            samplePhysicalTarget(
              target,
              body.targets[1]!.segments[segment.bone]!,
              0,
              input.rate,
            );

          rigid.setLinvel(
            AutoMovieEngineVector3.add(
              sampled.velocity,
              AutoMovieEngineVector3.cross(
                sampled.angularVelocity,
                AutoMovieEngineQuaternion.rotateVector(
                  target.rotation,
                  segment.centerOfMass,
                ),
              ),
            ),
          );
          rigid.setAngvel(sampled.angularVelocity);
        }
      }
      local[segment.bone] = rigid;
      // Simulation-only colliders collide with the segment's own shapes.
      for (const shape of [
        ...segment.shapes,
        ...(segment.contactShapes ?? []),
      ]) {
        const material: IAutoMoviePhysicalMaterial =
          body.profile.materials.find(
            (candidate: (typeof body.profile.materials)[number]): boolean =>
              candidate.id === shape.material,
          )!;
        // A hull shape carries its hull from here on, built once.
        const solid: IAutoMoviePhysicalShape =
          shape.kind === "hull" && shape.hull === undefined
            ? {
                ...shape,
                hull: AutoMovieEnginePhysicalHullFaces.build(shape.points),
              }
            : shape;
        const collider: AutoMovieEngineXpbdCollider = restored
          ? colliders[ci++]!
          : world.createCollider(
              rigid,
              solid,
              material.friction,
              material.restitution,
              material.compliance > 0,
            );
        bound.colliders[collider.handle] = {
          body: body.id,
          bone: segment.bone,
          shape: shape.id,
          material: shape.material,
        };
        bound.surfaces[collider.handle] = {
          body: body.id,
          compliance:
            material.compliance *
            (body.mode.kind === "exaggerated" ? body.mode.compliance : 1),
          damping: material.damping,
          friction: material.friction,
          gain: body.mode.kind === "exaggerated" ? body.mode.impulse : 1,
        };
        if (material.compliance > 0) {
          const depth: number = material.maximumCompression!;
          let coreShape: IAutoMoviePhysicalShape;
          if (shape.kind === "box")
            coreShape = {
              ...shape,
              halfExtents: {
                x: shape.halfExtents.x - depth,
                y: shape.halfExtents.y - depth,
                z: shape.halfExtents.z - depth,
              },
            };
          else if (shape.kind === "sphere" || shape.kind === "capsule")
            coreShape = { ...shape, radius: shape.radius - depth };
          else if (shape.kind === "hull") {
            const eroded: IAutoMovieVector3[] = AutoMovieEnginePhysics.physicalHullFacesErode(
              AutoMovieEnginePhysics.physicalShapeHull(shape),
              depth,
            );
            coreShape = {
              ...shape,
              points: eroded,
              hull: AutoMovieEnginePhysicalHullFaces.build(eroded),
            };
          } else {
            shape satisfies never;
            throw new Error("Unknown physical shape kind");
          }
          const inner: AutoMovieEngineXpbdCollider = restored
            ? colliders[ci++]!
            : world.createCollider(
                rigid,
                coreShape,
                material.friction,
                material.restitution,
                false,
              );
          bound.colliders[inner.handle] = {
            body: body.id,
            bone: segment.bone,
            shape: shape.id,
            material: shape.material,
          };
        }
      }
    }
    const solved: Record<string, AutoMovieEngineXpbdJoint> =
      Object.create(null);
    for (const joint of body.profile.joints)
      solved[joint.id] = restored
        ? joints[ji++]!
        : world.createJoint(joint, local[joint.parent]!, local[joint.child]!);
    bound.joints.push(solved);
    const order: IAutoMoviePhysicalJoint[] = [];
    const pending: Set<IAutoMoviePhysicalJoint> = new Set(body.profile.joints);
    while (pending.size > 0)
      for (const joint of pending)
        if (
          ![...pending].some(
            (next: IAutoMoviePhysicalJoint): boolean =>
              next.parent === joint.child,
          )
        ) {
          order.push(joint);
          pending.delete(joint);
        }
    bound.gravityOrder.push(order);
    bound.order.push([
      body.profile.segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          !body.profile.joints.some(
            (joint: IAutoMoviePhysicalJoint): boolean =>
              joint.child === segment.bone,
          ),
      )!,
      ...[...order]
        .reverse()
        .map(
          (joint: IAutoMoviePhysicalJoint): IAutoMoviePhysicalSegment =>
            body.profile.segments.find(
              (segment: IAutoMoviePhysicalSegment): boolean =>
                segment.bone === joint.child,
            )!,
        ),
    ]);
  }
  for (const body of input.bodies) {
    const parents: Map<string, IAutoMoviePhysicalJoint> =
      bound.jointByChild.get(body.id)!;
    const posture: Set<string> = new Set(
      body.balance?.pattern.limbs.flatMap(
        (
          limb: NonNullable<typeof body.balance>["pattern"]["limbs"][number],
        ): string[] => limb.chain,
      ) ?? [],
    );
    if (body.supportTracking && (body.supportTracking.iterations ?? 24) > 0) {
      for (const bone of [...posture]) {
        let parent: string | undefined = parents.get(bone)?.parent;
        while (parent !== undefined) {
          posture.add(parent);
          parent = parents.get(parent)?.parent;
        }
      }
      posture.delete(bound.order.get(body.id)![0]!.bone);
    }
    bound.posture.set(body.id, posture);
    const descendants: Map<string, readonly string[]> = new Map();
    const children: Map<string, string[]> = new Map();
    for (const joint of body.profile.joints) {
      const list: string[] = children.get(joint.parent) ?? [];
      list.push(joint.child);
      children.set(joint.parent, list);
    }
    for (const segment of [...bound.order.get(body.id)!].reverse())
      descendants.set(segment.bone, [
        segment.bone,
        ...(children.get(segment.bone) ?? []).flatMap(
          (bone: string): readonly string[] => descendants.get(bone)!,
        ),
      ]);
    bound.descendants.set(body.id, descendants);
    function select(excluded: ReadonlySet<string>): ReadonlySet<string> {
      return new Set(
        (body.supportTracking?.pattern.limbs ?? [])
          .filter(
            (
              limb: NonNullable<
                typeof body.supportTracking
              >["pattern"]["limbs"][number],
            ): boolean =>
              !limb.chain.some((bone: string): boolean => excluded.has(bone)),
          )
          .flatMap(
            (
              limb: NonNullable<
                typeof body.supportTracking
              >["pattern"]["limbs"][number],
            ): readonly string[] =>
              limb.chain
                .filter((bone: string): boolean => parents.has(bone))
                .flatMap(
                  (bone: string): readonly string[] => descendants.get(bone)!,
                ),
          ),
      );
    }
    bound.supportCoordinates.set(body.id, {
      all: select(new Set()),
      disjoint: select(posture),
    });
  }
  // The floor is a stationary kinematic box whose top face lies at the
  // floor height across the admitted floor bounds.
  const floor: AutoMovieEngineXpbdCollider = restored
    ? colliders[ci]!
    : world.createCollider(
        world.createBody(false, {
          position: {
            x: (input.floorBounds.min.x + input.floorBounds.max.x) / 2,
            y: input.floor - input.floorBounds.thickness / 2,
            z: (input.floorBounds.min.z + input.floorBounds.max.z) / 2,
          },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
        {
          id: "plane",
          material: "floor",
          kind: "box",
          halfExtents: {
            x: (input.floorBounds.max.x - input.floorBounds.min.x) / 2,
            y: input.floorBounds.thickness / 2,
            z: (input.floorBounds.max.z - input.floorBounds.min.z) / 2,
          },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        0.7,
        0,
        false,
      );
  bound.floor = floor.parent()!;
  bound.colliders.set(floor.handle, {
    body: "floor",
    bone: "floor",
    shape: "plane",
    material: "floor",
  });
  bound.surfaces.set(floor.handle, {
    body: "floor",
    compliance: 0,
    damping: 0,
    friction: 0.7,
    gain: 1,
  });

  return bound;
}
