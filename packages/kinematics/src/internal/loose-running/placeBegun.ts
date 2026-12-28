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

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { frameMotion } from "../frame-moving/frameMotion";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { readPose } from "../frame-moving/readPose";
import { relativeTo } from "../frame-moving/relativeTo";
import type { ITimed } from "../leg-solving/ITimed";
import { standRoot } from "../piece-joining/standRoot";
import { linkFrame } from "../staging-reporting/linkFrame";
import { looseLinks } from "./looseLinks";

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
  const statesByBody: Map<number, Map<number | null, IState>> = new Map();
  for (let i: number = 0; i < states.length; ++i) {
    const one: IState = states[i]!;
    let byLoose: Map<number | null, IState> | undefined = statesByBody.get(one.part.body);
    if (byLoose === undefined) {
      byLoose = new Map();
      statesByBody.set(one.part.body, byLoose);
    }
    if (!byLoose.has(one.part.loose)) byLoose.set(one.part.loose, one);
  }
  const stateOf = (body: number, loose: number | null): IState | undefined =>
    statesByBody.get(body)?.get(loose);
  const sweptFramesByBody: Map<number, Float64Array | null> = new Map();
  const looseLinkIndexByBody: Map<number, Map<number, readonly [loose: number, at: number]>> = new Map();
  const ledAt = (frame: IAutoMovieResolvedFrame): IMoving | null => {
    const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frame],
      second,
      "right",
      (at) => at === second && frame.type === "derived" ? looseSites(frame) : [],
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
    if (free !== undefined) return frameOfLink(free.places, 0);
    let linkMap = looseLinkIndexByBody.get(body);
    if (linkMap === undefined) {
      linkMap = new Map();
      const looseList = rig.rig.loose ?? [];
      for (let loose: number = 0; loose < looseList.length; ++loose) {
        if (stateOf(body, loose) === undefined) continue;
        const links: readonly number[] = looseLinks(rig, loose);
        for (let at: number = 0; at < links.length; ++at) {
          const ownLink: number = links[at]!;
          if (!linkMap.has(ownLink)) linkMap.set(ownLink, [loose, at]);
        }
      }
      looseLinkIndexByBody.set(body, linkMap);
    }
    const found = linkMap.get(link);
    if (found === undefined) return null;
    return frameOfLink(stateOf(body, found[0])!.places, found[1]);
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
      let frames: Float64Array | null | undefined = sweptFramesByBody.get(body);
      if (frames === undefined) {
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
        frames = swept.success ? swept.value.frames : null;
        sweptFramesByBody.set(body, frames);
      }
      if (frames === null) return null;
      return AutoMovieGeometryRigidTransform.prepareCompose(placed)(
        relativeTo(frameOfLink(frames, above), frameOfLink(frames, link)),
      );
    }
    return null;
  };

  // Resolve a loose leaf exactly as when it is itself the end. An earlier
  // held frame cannot borrow the state of this run.
  function looseSites(
    frame: IAutoMovieResolvedFrame,
  ): AutoMovieKinematicsFrameReading.ILoose[] {
    if (frame.type === "derived") return frame.of.flatMap(looseSites);
    if (frame.type !== "loose") return [];
    const at = place(frame);
    return at === null ? [] : [{ frame, at, velocity: null }];
  }

  function place(
    frame: IAutoMovieResolvedFrame,
  ): IAutoMovieRigidTransform | null {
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
      : { at: frameOfLink(free.places, 0), velocity: WORLD.velocity };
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
  }
  return place;
}

type IState = AutoMoviePhysicsLooseSimulation.IState;
