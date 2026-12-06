import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { length } from "../vectors/vector3/length";
import { prepareRespondXpbdArticulation } from "../xpbd-articulation/prepareRespondXpbdArticulation";
import { prepareXpbdJointMotors } from "../xpbd-joint/prepareXpbdJointMotors";
import { groupXpbdContactManifolds } from "../xpbd-contact/groupXpbdContactManifolds";
import { prepareDetectXpbdContacts } from "../xpbd-contact/prepareDetectXpbdContacts";
import { prepareXpbdFramePairs } from "../xpbd-contact/prepareXpbdFramePairs";
import { prepareSolveXpbdContactPositions } from "../xpbd-contact/prepareSolveXpbdContactPositions";
import { prepareSolveXpbdContactVelocities } from "../xpbd-contact/prepareSolveXpbdContactVelocities";
import { prepareDeriveXpbdVelocity } from "../xpbd-dynamics/prepareDeriveXpbdVelocity";
import { preparePredictXpbdBody } from "../xpbd-dynamics/preparePredictXpbdBody";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";
import type { IXpbdWorldStep } from "./IXpbdWorldStep";
import type { XpbdWorldStepBounds } from "./XpbdWorldStepBounds";

/**
 * Bind the contact, integration and joint kernels of one world substep.
 *
 * The broad phase sweeps once per `substeps` substeps while every collider
 * stays inside its widened bounds (`prepareXpbdFramePairs`); each substep
 * tests only the collected pairs, which are exactly the pairs a sweep of
 * that substep finds.
 *
 * Once every body stands at its predicted pose, each collider's bounds are
 * read once into a table by creation index, which the `predicted` callback,
 * the pair collection and detection share. A body the callback makes
 * dynamic, such as a settled body it wakes and returns to its held pose,
 * has its colliders' rows read again before detection, as box2d moves only
 * the proxy of a body whose transform changed (`b2BroadPhase_MoveProxy`,
 * `src/broad_phase.c:77`, box2d 4f5245d, MIT). Without a callback and without
 * a dynamic body nothing is read.
 */
export function prepareXpbdWorldStep(
  world: IXpbdWorldStep,
): (predicted?: (boxes: readonly XpbdWorldStepBounds[]) => void) => void {
  const h: number = world.timestep;
  const derive: (body: AutoMovieEngineXpbdBody) => void =
    prepareDeriveXpbdVelocity(h);
  const predict: (body: AutoMovieEngineXpbdBody) => void =
    preparePredictXpbdBody(world.gravity, h, derive);
  const detect: (boxes: readonly XpbdWorldStepBounds[]) => AutoMovieEngineXpbdWorld.IContact[] =
    prepareDetectXpbdContacts(
      world.filter,
      world.allowedError,
      prepareXpbdFramePairs(world.substeps * h),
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
      length(world.gravity),
    );
  const acceleration: number = h ** 4;
  const respond = prepareRespondXpbdArticulation();
  const motors = prepareXpbdJointMotors(h);
  const read = (): XpbdWorldStepBounds[] =>
    world.colliders.map(
      (collider: AutoMovieEngineXpbdCollider): XpbdWorldStepBounds => collider.bounds(),
    );
  const anyDynamic = (): boolean =>
    world.bodies.some((body: AutoMovieEngineXpbdBody): boolean => body.dynamic);
  return (predicted) => {
    for (const body of world.bodies) {
      predict(body);
      if (body.dynamic) body.freezeInverseInertia();
    }
    let boxes: XpbdWorldStepBounds[] | undefined;
    if (predicted !== undefined) {
      boxes = read();
      const resting: AutoMovieEngineXpbdBody[] = world.bodies.filter(
        (body: AutoMovieEngineXpbdBody): boolean => !body.dynamic,
      );
      predicted(boxes);
      const woken: Set<AutoMovieEngineXpbdBody> = new Set(
        resting.filter((body: AutoMovieEngineXpbdBody): boolean => body.dynamic),
      );
      if (woken.size !== 0)
        for (const [index, collider] of world.colliders.entries())
          if (woken.has(collider.body)) boxes[index] = collider.bounds();
    }
    if (!anyDynamic()) {
      world.writeContacts([]);
      for (const body of world.bodies) body.rootTask = undefined;
      return;
    }
    world.writeContacts(detect(boxes ?? read()));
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
