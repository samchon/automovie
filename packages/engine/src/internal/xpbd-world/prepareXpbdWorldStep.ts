import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { powBinary64 } from "../binary64/binary64Operations";
import { length } from "../vectors/vector3/length";
import { prepareRespondXpbdArticulation } from "../xpbd-articulation/prepareRespondXpbdArticulation";
import { groupXpbdContactManifolds } from "../xpbd-contact/groupXpbdContactManifolds";
import { prepareDetectXpbdContacts } from "../xpbd-contact/prepareDetectXpbdContacts";
import { prepareSolveXpbdContactPositions } from "../xpbd-contact/prepareSolveXpbdContactPositions";
import { prepareSolveXpbdContactVelocities } from "../xpbd-contact/prepareSolveXpbdContactVelocities";
import { prepareXpbdFramePairs } from "../xpbd-contact/prepareXpbdFramePairs";
import { prepareDeriveXpbdVelocity } from "../xpbd-dynamics/prepareDeriveXpbdVelocity";
import { preparePredictXpbdBody } from "../xpbd-dynamics/preparePredictXpbdBody";
import { prepareXpbdJointMotors } from "../xpbd-joint/prepareXpbdJointMotors";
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
    prepareSolveXpbdContactVelocities(h, length(world.gravity));
  const acceleration: number = powBinary64(h, 4);
  const respond = prepareRespondXpbdArticulation();
  const motors = prepareXpbdJointMotors(h);
  const reusedBoxes: XpbdWorldStepBounds[] = [];
  const fillBoxes = (
    target: XpbdWorldStepBounds[],
  ): XpbdWorldStepBounds[] => {
    const colliders: readonly AutoMovieEngineXpbdCollider[] = world.colliders;
    const count: number = colliders.length;
    target.length = count;
    for (let i: number = 0; i < count; i++) target[i] = colliders[i]!.bounds();
    return target;
  };
  return (predicted) => {
    const bodies: readonly AutoMovieEngineXpbdBody[] = world.bodies;
    let hasDynamic: boolean = false;
    for (let i: number = 0; i < bodies.length; i++) {
      const body: AutoMovieEngineXpbdBody = bodies[i]!;
      predict(body);
      if (body.dynamic) {
        hasDynamic = true;
        body.freezeInverseInertia();
      }
    }
    let boxes: XpbdWorldStepBounds[] | undefined;
    if (predicted !== undefined) {
      boxes = fillBoxes(
        new Array<XpbdWorldStepBounds>(world.colliders.length),
      );
      const resting: AutoMovieEngineXpbdBody[] = [];
      for (let i: number = 0; i < bodies.length; i++) {
        const body: AutoMovieEngineXpbdBody = bodies[i]!;
        if (!body.dynamic) resting.push(body);
      }
      predicted(boxes);
      let woken: Set<AutoMovieEngineXpbdBody> | undefined;
      for (let i: number = 0; i < resting.length; i++) {
        const body: AutoMovieEngineXpbdBody = resting[i]!;
        if (body.dynamic) {
          hasDynamic = true;
          (woken ??= new Set()).add(body);
        }
      }
      if (woken !== undefined) {
        const colliders: readonly AutoMovieEngineXpbdCollider[] =
          world.colliders;
        for (let i: number = 0; i < colliders.length; i++) {
          const collider: AutoMovieEngineXpbdCollider = colliders[i]!;
          if (woken.has(collider.body)) boxes[i] = collider.bounds();
        }
      }
    }
    if (!hasDynamic) {
      world.writeContacts([]);
      for (let i: number = 0; i < bodies.length; i++)
        bodies[i]!.rootTask = undefined;
      return;
    }
    const detected: AutoMovieEngineXpbdWorld.IContact[] = detect(
      boxes ?? fillBoxes(reusedBoxes),
    );
    world.writeContacts(detected);
    const patches: AutoMovieEngineXpbdWorld.IPatches =
      groupXpbdContactManifolds(detected);
    const joints: IXpbdJointTopology = world.topology();
    joints.positions(acceleration);
    // Contact corrections move each jointed body's whole tree along the free
    // axes, so they cannot pull a body off its joints after the joint pass.
    contactPositions(
      patches,
      joints.forest.roots.length === 0
        ? undefined
        : respond(joints.forest, detected),
    );
    for (let i: number = 0; i < bodies.length; i++) {
      const body: AutoMovieEngineXpbdBody = bodies[i]!;
      if (body.dynamic) derive(body);
    }
    contactVelocities(patches);
    if (joints.forest.roots.length !== 0 || joints.loopMotors.length !== 0)
      motors(joints.forest.roots, joints.loopMotors, patches);
    for (let i: number = 0; i < bodies.length; i++)
      bodies[i]!.rootTask = undefined;
  };
}
