import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";
import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { readXpbdManifolds } from "../physical-contact-recording/readXpbdManifolds";
import { buildXpbdArticulationForest } from "../xpbd-articulation/buildXpbdArticulationForest";
import { prepareXpbdJointPositions } from "../xpbd-joint/prepareXpbdJointPositions";
import { prepareXpbdLoopMotors } from "../xpbd-joint/prepareXpbdLoopMotors";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";
import type { IXpbdWorldBindings } from "./IXpbdWorldBindings";
import { prepareXpbdWorldStep } from "./prepareXpbdWorldStep";

/** One world's handles, contacts and cached joint topology. */
export class XpbdWorldRuntime {
  public readonly gravity: IAutoMovieVector3;

  private found: AutoMovieCoreXpbdWorld.IContact[] = [];
  private counter: number = 0;
  private jointTopology: IXpbdJointTopology | undefined;
  private readonly joined: boolean[][] = [];

  public constructor(
    private readonly owner: IXpbdWorldBindings,
    gravity: IAutoMovieVector3,
  ) {
    this.gravity = { ...gravity };
  }

  private readonly invalidateTopology = (): void => {
    this.jointTopology = undefined;
  };

  private topology(): IXpbdJointTopology {
    if (this.jointTopology === undefined) {
      const forest: AutoMovieCoreXpbdArticulation.IForest =
        buildXpbdArticulationForest(this.owner.joints);
      this.jointTopology = {
        forest,
        positions: prepareXpbdJointPositions(forest),
        loopMotors: forest.loops.map(prepareXpbdLoopMotors),
      };
    }
    return this.jointTopology;
  }

  public forest(): AutoMovieCoreXpbdArticulation.IForest {
    return this.topology().forest;
  }

  public createBody(
    dynamic: boolean,
    pose: IAutoMovieRigidTransform,
    gravityScale: number = 1,
  ): AutoMovieCoreXpbdBody {
    const body: AutoMovieCoreXpbdBody = new AutoMovieCoreXpbdBody(
      this.counter++,
      dynamic,
      pose.position,
      pose.rotation,
    );
    body.gravityScale = gravityScale;
    this.owner.bodies.push(body);
    return body;
  }

  public createCollider(
    body: AutoMovieCoreXpbdBody,
    shape: IAutoMoviePhysicalShape,
    friction: number,
    restitution: number,
    sensor: boolean,
  ): AutoMovieCoreXpbdCollider {
    const collider: AutoMovieCoreXpbdCollider =
      new AutoMovieCoreXpbdCollider(
        this.counter++,
        body,
        shape,
        friction,
        restitution,
        sensor,
      );
    this.owner.colliders.push(collider);
    return collider;
  }

  public createJoint(
    joint: IAutoMoviePhysicalJoint,
    parent: AutoMovieCoreXpbdBody,
    child: AutoMovieCoreXpbdBody,
  ): AutoMovieCoreXpbdJoint {
    const created: AutoMovieCoreXpbdJoint = new AutoMovieCoreXpbdJoint(
      this.counter++,
      parent,
      child,
      joint,
    );
    this.owner.adoptJoint(created);
    return created;
  }

  public adoptJoint(
    joint: AutoMovieCoreXpbdJoint,
  ): void {
    this.owner.joints.push(joint);
    const { parent, child } = joint;
    const first: number = Math.min(parent.handle, child.handle);
    const second: number = Math.max(parent.handle, child.handle);
    (this.joined[first] ??= [])[second] = true;
    parent.onDynamicChange(this.invalidateTopology);
    child.onDynamicChange(this.invalidateTopology);
    this.invalidateTopology();
  }

  public prepareStep(
    filter?: AutoMovieCoreXpbdWorld.Filter,
    substeps: number = 1,
  ): (
    predicted?: (
      boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[],
    ) => void,
  ) => void {
    return prepareXpbdWorldStep({
      timestep: this.owner.timestep,
      gravity: this.owner.gravity,
      allowedError: this.owner.allowedError,
      contactFrequency: this.owner.contactFrequency,
      substeps,
      bodies: this.owner.bodies,
      colliders: this.owner.colliders,
      filter: (a, b): boolean => {
        const first: number = Math.min(a.body.handle, b.body.handle);
        const second: number = Math.max(a.body.handle, b.body.handle);
        return (
          this.joined[first]?.[second] !== true &&
          (filter === undefined || filter(a, b))
        );
      },
      topology: (): IXpbdJointTopology => this.topology(),
      readContacts: (): readonly AutoMovieCoreXpbdWorld.IContact[] =>
        this.lastContacts(),
      writeContacts: (contacts): void => this.adoptContacts(contacts),
    });
  }

  public manifolds(): AutoMovieCoreXpbdWorld.IManifold[] {
    return readXpbdManifolds(this.found, this.owner.timestep);
  }

  public intersections(): AutoMovieCoreXpbdWorld.IIntersection[] {
    return this.found
      .filter(
        (contact: AutoMovieCoreXpbdWorld.IContact): boolean =>
          contact.a.sensor || contact.b.sensor,
      )
      .map(
        (
          contact: AutoMovieCoreXpbdWorld.IContact,
        ): AutoMovieCoreXpbdWorld.IIntersection => ({
          a: contact.a,
          b: contact.b,
        }),
      );
  }

  public lastContacts(): readonly AutoMovieCoreXpbdWorld.IContact[] {
    return this.found;
  }

  public adoptContacts(
    contacts: AutoMovieCoreXpbdWorld.IContact[],
  ): void {
    this.found = contacts;
  }

  public resume(
    next: number,
  ): void {
    this.counter = next;
  }
}
