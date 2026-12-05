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
import { buildXpbdArticulationForest } from "../xpbd-articulation/buildXpbdArticulationForest";
import { prepareXpbdJointPositions } from "../xpbd-joint/prepareXpbdJointPositions";
import { prepareXpbdLoopMotors } from "../xpbd-joint/prepareXpbdLoopMotors";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";
import { prepareXpbdWorldStep } from "./prepareXpbdWorldStep";

type IXpbdWorldBindings = Pick<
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

/** One world's handles, contacts and cached joint topology. */
export class XpbdWorldRuntime {
  public readonly gravity: IAutoMovieVector3;

  private found: AutoMovieEngineXpbdWorld.IContact[] = [];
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
      const forest: AutoMovieEngineXpbdArticulation.IForest =
        buildXpbdArticulationForest(this.owner.joints);
      this.jointTopology = {
        forest,
        positions: prepareXpbdJointPositions(forest),
        loopMotors: forest.loops.map(prepareXpbdLoopMotors),
      };
    }
    return this.jointTopology;
  }

  public forest(): AutoMovieEngineXpbdArticulation.IForest {
    return this.topology().forest;
  }

  public createBody(
    dynamic: boolean,
    pose: IAutoMovieRigidTransform,
    gravityScale: number = 1,
  ): AutoMovieEngineXpbdBody {
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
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
    body: AutoMovieEngineXpbdBody,
    shape: IAutoMoviePhysicalShape,
    friction: number,
    restitution: number,
    sensor: boolean,
  ): AutoMovieEngineXpbdCollider {
    const collider: AutoMovieEngineXpbdCollider =
      new AutoMovieEngineXpbdCollider(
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
    parent: AutoMovieEngineXpbdBody,
    child: AutoMovieEngineXpbdBody,
  ): AutoMovieEngineXpbdJoint {
    const created: AutoMovieEngineXpbdJoint = new AutoMovieEngineXpbdJoint(
      this.counter++,
      parent,
      child,
      joint,
    );
    this.owner.adoptJoint(created);
    return created;
  }

  public adoptJoint(
    joint: AutoMovieEngineXpbdJoint,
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
    filter?: AutoMovieEngineXpbdWorld.Filter,
    substeps: number = 1,
  ): (predicted?: () => void) => void {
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
      readContacts: (): readonly AutoMovieEngineXpbdWorld.IContact[] =>
        this.lastContacts(),
      writeContacts: (contacts): void => this.adoptContacts(contacts),
    });
  }

  public manifolds(): AutoMovieEngineXpbdWorld.IManifold[] {
    return AutoMovieEnginePhysics.readXpbdManifolds(
      this.found,
      this.owner.timestep,
    );
  }

  public intersections(): AutoMovieEngineXpbdWorld.IIntersection[] {
    return this.found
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

  public lastContacts(): readonly AutoMovieEngineXpbdWorld.IContact[] {
    return this.found;
  }

  public adoptContacts(
    contacts: AutoMovieEngineXpbdWorld.IContact[],
  ): void {
    this.found = contacts;
  }

  public resume(
    next: number,
  ): void {
    this.counter = next;
  }
}
