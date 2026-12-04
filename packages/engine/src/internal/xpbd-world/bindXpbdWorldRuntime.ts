import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { solveXpbdArticulation } from "../../physics/internal/solveXpbdArticulation";
import { solveXpbdJoints } from "../../physics/internal/solveXpbdJoints";
import {
  prepareXpbdWorldStep,
  type IXpbdJointTopology,
} from "./prepareXpbdWorldStep";

export type IXpbdWorldBindings = Pick<
  AutoMovieEngineXpbdWorld,
  | "gravity"
  | "bodies"
  | "colliders"
  | "joints"
  | "timestep"
  | "allowedError"
  | "contactFrequency"
  | "adoptJoint"
>;

export interface IXpbdWorldRuntime {
  readonly owner: IXpbdWorldBindings;
  readonly gravity: IAutoMovieVector3;
  found: AutoMovieEngineXpbdWorld.IContact[];
  counter: number;
  jointTopology: IXpbdJointTopology | undefined;
  readonly joined: boolean[][];
  readonly invalidateTopology: () => void;
}

/** Bind one world's ownership, contact state and joint cache. */
export function bindXpbdWorldRuntime(
  owner: IXpbdWorldBindings,
  gravity: IAutoMovieVector3,
): IXpbdWorldRuntime {
  const runtime: IXpbdWorldRuntime = {
    owner,
    gravity: { ...gravity },
    found: [],
    counter: 0,
    jointTopology: undefined,
    joined: [],
    invalidateTopology: (): void => {
      runtime.jointTopology = undefined;
    },
  };
  return runtime;
}

function topology(runtime: IXpbdWorldRuntime): IXpbdJointTopology {
  if (runtime.jointTopology === undefined) {
    const forest: AutoMovieEngineXpbdArticulation.IForest =
      solveXpbdArticulation.forest(runtime.owner.joints);
    runtime.jointTopology = {
      forest,
      positions: solveXpbdJoints.preparePositions(forest),
      loopMotors: forest.loops.map(solveXpbdJoints.prepareLoopMotors),
    };
  }
  return runtime.jointTopology;
}

export function readXpbdWorldForest(
  runtime: IXpbdWorldRuntime,
): AutoMovieEngineXpbdArticulation.IForest {
  return topology(runtime).forest;
}

export function createXpbdWorldBody(
  runtime: IXpbdWorldRuntime,
  dynamic: boolean,
  pose: IAutoMovieRigidTransform,
  gravityScale: number = 1,
): AutoMovieEngineXpbdBody {
  const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
    runtime.counter++,
    dynamic,
    pose.position,
    pose.rotation,
  );
  body.gravityScale = gravityScale;
  runtime.owner.bodies.push(body);
  return body;
}

export function createXpbdWorldCollider(
  runtime: IXpbdWorldRuntime,
  body: AutoMovieEngineXpbdBody,
  shape: IAutoMoviePhysicalShape,
  friction: number,
  restitution: number,
  sensor: boolean,
): AutoMovieEngineXpbdCollider {
  const collider: AutoMovieEngineXpbdCollider =
    new AutoMovieEngineXpbdCollider(
      runtime.counter++,
      body,
      shape,
      friction,
      restitution,
      sensor,
    );
  runtime.owner.colliders.push(collider);
  return collider;
}

export function createXpbdWorldJoint(
  runtime: IXpbdWorldRuntime,
  joint: IAutoMoviePhysicalJoint,
  parent: AutoMovieEngineXpbdBody,
  child: AutoMovieEngineXpbdBody,
): AutoMovieEngineXpbdJoint {
  const created: AutoMovieEngineXpbdJoint = new AutoMovieEngineXpbdJoint(
    runtime.counter++,
    parent,
    child,
    joint,
  );
  runtime.owner.adoptJoint(created);
  return created;
}

export function adoptXpbdWorldJoint(
  runtime: IXpbdWorldRuntime,
  joint: AutoMovieEngineXpbdJoint,
): void {
  runtime.owner.joints.push(joint);
  const { parent, child } = joint;
  const first: number = Math.min(parent.handle, child.handle);
  const second: number = Math.max(parent.handle, child.handle);
  (runtime.joined[first] ??= [])[second] = true;
  parent.onDynamicChange(runtime.invalidateTopology);
  child.onDynamicChange(runtime.invalidateTopology);
  runtime.invalidateTopology();
}

export function bindXpbdWorldStep(
  runtime: IXpbdWorldRuntime,
  filter?: AutoMovieEngineXpbdWorld.Filter,
): (predicted?: () => void) => void {
  return prepareXpbdWorldStep({
    timestep: runtime.owner.timestep,
    gravity: runtime.owner.gravity,
    allowedError: runtime.owner.allowedError,
    contactFrequency: runtime.owner.contactFrequency,
    bodies: runtime.owner.bodies,
    colliders: runtime.owner.colliders,
    filter: (a, b): boolean => {
      const first: number = Math.min(a.body.handle, b.body.handle);
      const second: number = Math.max(a.body.handle, b.body.handle);
      return (
        runtime.joined[first]?.[second] !== true &&
        (filter === undefined || filter(a, b))
      );
    },
    topology: (): IXpbdJointTopology => topology(runtime),
    readContacts: (): readonly AutoMovieEngineXpbdWorld.IContact[] =>
      readXpbdWorldContacts(runtime),
    writeContacts: (contacts): void => adoptXpbdWorldContacts(runtime, contacts),
  });
}

export function readXpbdWorldManifolds(
  runtime: IXpbdWorldRuntime,
): AutoMovieEngineXpbdWorld.IManifold[] {
  return AutoMovieEnginePhysics.readXpbdManifolds(
    runtime.found,
    runtime.owner.timestep,
  );
}

export function readXpbdWorldIntersections(
  runtime: IXpbdWorldRuntime,
): AutoMovieEngineXpbdWorld.IIntersection[] {
  return runtime.found
    .filter(
      (contact: AutoMovieEngineXpbdWorld.IContact): boolean =>
        contact.a.sensor || contact.b.sensor,
    )
    .map(
      (
        contact: AutoMovieEngineXpbdWorld.IContact,
      ): AutoMovieEngineXpbdWorld.IIntersection => ({
        a: contact.a,
        b: contact.b,
      }),
    );
}

export function readXpbdWorldContacts(
  runtime: IXpbdWorldRuntime,
): readonly AutoMovieEngineXpbdWorld.IContact[] {
  return runtime.found;
}

export function adoptXpbdWorldContacts(
  runtime: IXpbdWorldRuntime,
  contacts: AutoMovieEngineXpbdWorld.IContact[],
): void {
  runtime.found = contacts;
}

export function resumeXpbdWorldHandles(
  runtime: IXpbdWorldRuntime,
  next: number,
): void {
  runtime.counter = next;
}
