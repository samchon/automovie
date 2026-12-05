import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdIntegration } from "../../physics/AutoMovieEngineXpbdIntegration";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { prepareRespondXpbdArticulation } from "../xpbd-articulation/prepareRespondXpbdArticulation";
import { prepareXpbdJointMotors } from "../xpbd-joint/prepareXpbdJointMotors";
import { groupXpbdContactManifolds } from "../xpbd-contact/groupXpbdContactManifolds";
import { prepareDetectXpbdContacts } from "../xpbd-contact/prepareDetectXpbdContacts";
import { prepareXpbdFramePairs } from "../xpbd-contact/prepareXpbdFramePairs";
import { prepareSolveXpbdContactPositions } from "../xpbd-contact/prepareSolveXpbdContactPositions";
import { prepareSolveXpbdContactVelocities } from "../xpbd-contact/prepareSolveXpbdContactVelocities";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";

interface IXpbdWorldStep {
  readonly timestep: number;
  readonly gravity: IAutoMovieVector3;
  readonly allowedError: number;
  readonly contactFrequency: number;
  /** Substeps one broad-phase collection is widened to cover. */
  readonly substeps: number;
  readonly bodies: readonly AutoMovieEngineXpbdBody[];
  readonly colliders: readonly AutoMovieEngineXpbdCollider[];
  readonly filter: AutoMovieEngineXpbdWorld.Filter;
  readonly topology: () => IXpbdJointTopology;
  readonly readContacts: () => readonly AutoMovieEngineXpbdWorld.IContact[];
  readonly writeContacts: (
    contacts: AutoMovieEngineXpbdWorld.IContact[],
  ) => void;
}


/**
 * Bind the contact, integration and joint kernels of one world substep.
 *
 * The broad phase sweeps once per `substeps` substeps while every collider
 * stays inside its widened bounds (`prepareXpbdFramePairs`); each substep
 * tests only the collected pairs, which are exactly the pairs a sweep of
 * that substep finds.
 */
export function prepareXpbdWorldStep(
  world: IXpbdWorldStep,
): (predicted?: () => void) => void {
  const h: number = world.timestep;
  const derive: (body: AutoMovieEngineXpbdBody) => void =
    AutoMovieEngineXpbdIntegration.prepareDerive(h);
  const predict: (body: AutoMovieEngineXpbdBody) => void =
    AutoMovieEngineXpbdIntegration.preparePredict(world.gravity, h, derive);
  const detect: () => AutoMovieEngineXpbdWorld.IContact[] =
    prepareDetectXpbdContacts(
      world.filter,
      world.allowedError,
      prepareXpbdFramePairs(
        world.substeps * h,
        AutoMovieEngineVector3.length(world.gravity),
      ),
    )(world.colliders);
  const contactPositions: ReturnType<typeof prepareSolveXpbdContactPositions> =
    prepareSolveXpbdContactPositions(
      h,
      world.allowedError,
      world.contactFrequency,
    );
  const contactVelocities: ReturnType<typeof prepareSolveXpbdContactVelocities> =
    prepareSolveXpbdContactVelocities(
      h,
      AutoMovieEngineVector3.length(world.gravity),
    );
  const acceleration: number = h ** 4;
  const respond = prepareRespondXpbdArticulation();
  const motors = prepareXpbdJointMotors(h);
  return (predicted) => {
    for (const body of world.bodies) {
      predict(body);
      if (body.dynamic) body.freezeInverseInertia();
    }
    predicted?.();
    if (
      !world.bodies.some(
        (body: AutoMovieEngineXpbdBody): boolean => body.dynamic,
      )
    ) {
      world.writeContacts([]);
      for (const body of world.bodies) body.rootTask = undefined;
      return;
    }
    world.writeContacts(detect());
    const dynamic: AutoMovieEngineXpbdBody[] = world.bodies.filter(
      (body: AutoMovieEngineXpbdBody): boolean => body.dynamic,
    );
    const patches: AutoMovieEngineXpbdWorld.IPatches =
      groupXpbdContactManifolds(world.readContacts());
    const joints: IXpbdJointTopology = world.topology();
    joints.positions(acceleration);
    // Contact corrections move each jointed body's whole tree along the free
    // axes, so they cannot pull a body off its joints after the joint pass.
    contactPositions(patches, respond(joints.forest, world.readContacts()));
    for (const body of dynamic) derive(body);
    contactVelocities(patches);
    motors(joints.forest.roots, joints.loopMotors, patches);
    for (const body of world.bodies) body.rootTask = undefined;
  };
}
