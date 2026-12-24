import {
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { WORLD } from "./WORLD";
import { frameMotion } from "./frameMotion";
import { linkFrame } from "./linkFrame";
import { looseLinks } from "./looseLinks";
import { readPose } from "./readPose";
import { relativeTo } from "./relativeTo";
import { standRoot } from "./standRoot";

/**
 * Place frames in the world at the second at which loose things begin.
 *
 * A frame on something that moves by itself follows its state, and any other one the finished
 * movement.
 *
 * @returns A reader that answers `null` for a frame that nothing places.
 */
export function placeBegun(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  states: readonly IState[],
  second: number,
): (frame: IAutoMovieResolvedFrame) => IAutoMovieRigidTransform | null {
  const { passes, staging } = timed;
  const stateOf = (body: number, loose: number | null): IState | undefined =>
    states.find(({ part }) => part.body === body && part.loose === loose);
  const ledAt = (frame: IAutoMovieResolvedFrame): IMoving | null => {
    const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frame],
      second,
      "right",
    );
    return read.success ? read.value[0]! : null;
  };
  /** Where a state has a link itself, or `null` when none tells it. */
  const ownPlace = (
    rig: IAutoMovieResolvedRig,
    body: number,
    link: number,
  ): IAutoMovieRigidTransform | null => {
    const free: IState | undefined = link === 0
      ? stateOf(body, null)
      : undefined;
    if (free !== undefined) return readFrame(free.places, 0);
    for (const loose of (rig.rig.loose ?? []).keys()) {
      const at: number = looseLinks(rig, loose).indexOf(link);
      const state: IState | undefined = at === -1
        ? undefined
        : stateOf(body, loose);
      if (state !== undefined) return readFrame(state.places, 7 * at);
    }
    return null;
  };
  /** A link that something loose carries. Joints between the two follow the finished movement. */
  const looseLinkAt = (
    body: number,
    link: number,
  ): IAutoMovieRigidTransform | null => {
    const { rig } = staging.bodies[body]!;
    for (let above: number = link; above >= 0; above = rig.links[above]!.parent) {
      const placed: IAutoMovieRigidTransform | null = ownPlace(
        rig,
        body,
        above,
      );
      if (placed === null) continue;
      if (above === link) return placed;
      const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
        passes,
        staging,
        pieces: standRoot(pieces, body),
        bodies: [body],
        second,
        side: "right",
      });
      const pose: IAutoMovieResolvedPose.IBody | undefined = read.success
        ? read.value.bodies[0]
        : undefined;
      // Without a movement of the body its joints are at rest.
      const swept: ReturnType<typeof passes.sweepTree> = passes.sweepTree({
        rig,
        pose: pose ?? { body, root: WORLD.at, values: Float64Array.from(rig.coordinates, (
          { rest },
        ) => rest), velocity: null, rates: null },
        want: {},
      });
      if (!swept.success) return null;
      const { frames } = swept.value;
      return AutoMovieGeometryRigidTransform.prepareCompose(placed)(
        relativeTo(readFrame(frames, 7 * above), readFrame(frames, 7 * link)),
      );
    }
    return null;
  };

  return (frame) => {
    if (
      frame.type === "derived" ||
      (frame.type === "fixed" &&
      frame.body === -1)
    )
      return ledAt(frame)?.at ??
      null;
    if (frame.type === "fixed") {
      const link: IAutoMovieRigidTransform | null = looseLinkAt(
        frame.body,
        frame.link,
      );
      return link === null
        ? (ledAt(frame)?.at ?? null)
        : AutoMovieGeometryRigidTransform.prepareCompose(link)(frame.transform);
    }
    const { rig } = staging.bodies[frame.body]!;
    const { on } = rig.rig.sites![frame.site]!;
    const { loose } = rig.sites[frame.site]!;
    const matter = rig.rig.loose?.[loose];
    const state: IState | undefined = stateOf(frame.body, loose);
    if (
      on.type !== "loose" ||
      matter === undefined ||
      matter.type === "joints" ||
      state === undefined
    )
      return null;
    const [site] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
      matter,
      on.points,
      [{ points: matter.rest.length / 3 }],
      on.rotation,
    );
    if (!site) return null;
    const gather = (values: Float64Array): Float64Array =>
      Float64Array.from(
        [...site.points].flatMap((point) => [
          values[3 * point]!,
          values[3 * point + 1]!,
          values[3 * point + 2]!,
        ]),
      );
    const free: IState | undefined = stateOf(frame.body, null);
    const root: IMoving | null = free === undefined
      ? ledAt(linkFrame(frame.body, 0))
      : { at: readFrame(free.places, 0), velocity: WORLD.velocity };
    if (root === null) return null;
    const placed = AutoMovieGeometryLooseSiteOperations.placeLooseSite(
      site,
      gather(state.places),
      gather(state.speeds),
      {
        rotation: root.at.rotation,
        angular: root.velocity.angular,
      },
    );
    return placed === null
      ? null
      : AutoMovieGeometryRigidTransform.prepareCompose(placed.at)(
          frame.transform,
        );
  };
}

type IState = AutoMoviePhysicsLooseSimulation.IState;

/** Read a place and an attitude out of a row of numbers. */
function readFrame(values: Float64Array, at: number): IAutoMovieRigidTransform {
  return {
    position: { x: values[at]!, y: values[at + 1]!, z: values[at + 2]! },
    rotation: {
      x: values[at + 3]!,
      y: values[at + 4]!,
      z: values[at + 5]!,
      w: values[at + 6]!,
    },
  };
}
