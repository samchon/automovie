import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerMotion,
  IAutoMovieError,
  IAutoMovieModelProducts,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTarget,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

/**
 * Thin compiler-SDK readers over an `IAutoMoviePerformanceReader` for gallery
 * takes and checks. Keeps world-frame composition, action lookup and on-demand
 * compiler queries consistent without introducing local algorithms.
 */
export namespace readPerformance {
  /** Read one sample on the performance clock, throwing on compiler failure. */
  export function sample(
    performance: Pick<IAutoMoviePerformanceReader, "read">,
    filmSecond: number,
    side?: IAutoMoviePerformanceReader.IInstant["side"],
  ): IAutoMoviePerformanceReader.ISample {
    const result = performance.read(
      side === undefined ? { filmSecond } : { filmSecond, side },
    );
    if (!result.success)
      throw new Error(result.errors.map((error) => error.reason).join("\n"));
    return result.value;
  }

  /** Read one subject row from the sample at `filmSecond`. */
  export function subject(
    performance: Pick<IAutoMoviePerformanceReader, "read">,
    id: string,
    filmSecond: number,
    side?: IAutoMoviePerformanceReader.IInstant["side"],
  ): IAutoMoviePerformanceReader.ISubject {
    const row = sample(performance, filmSecond, side).performers.find(
      (candidate) => candidate.id === id,
    );
    if (row === undefined)
      throw new Error(`Missing performer "${id}" at ${filmSecond} s.`);
    return row;
  }

  /** Read a performer's resolved bones in world coordinates at any film second. */
  export function bones(
    performance: IAutoMoviePerformanceReader,
    id: string,
  ): (filmSecond: number) => IAutoMovieResolvedBones {
    return (filmSecond: number): IAutoMovieResolvedBones => {
      const row = subject(performance, id, filmSecond);
      if (row.bones === null)
        throw new Error(`Missing keypoint bones for "${id}" at ${filmSecond} s.`);
      const compose = AutoMovieGeometryRigidTransform.prepareCompose(row.root);
      return row.bones.map(
        (bone: IAutoMovieResolvedBone | undefined): IAutoMovieResolvedBone | undefined => {
          if (bone === undefined) return undefined;
          const world = compose({
            position: bone.worldPosition,
            rotation: bone.worldRotation,
          });
          return {
            ...bone,
            worldPosition: world.position,
            worldRotation: world.rotation,
          };
        },
      );
    };
  }

  /** Read a performer's clinical pose at any film second. */
  export function pose(
    performance: IAutoMoviePerformanceReader,
    id: string,
  ): (filmSecond: number) => IAutoMoviePose {
    return (filmSecond: number): IAutoMoviePose => {
      const row = subject(performance, id, filmSecond);
      if (row.motion === null)
        throw new Error(`Missing motion pose for "${id}" at ${filmSecond} s.`);
      return row.motion.pose;
    };
  }

  /**
   * Whether a placed object performs its own movement, as a driven vehicle or a
   * ridden animal does. The performance casts it as a performer, so its root
   * and joints are in its subject row and it is no prop.
   */
  function moves(
    performance: Pick<IAutoMoviePerformanceReader, "actions">,
    id: string,
  ): boolean {
    return performance.actions.some(({ performer }) => performer === id);
  }

  /**
   * Read a placed object's world root, or a named site of a prop, at any film
   * second. A moving object's root comes from its subject row.
   */
  export function prop(
    performance: Pick<IAutoMoviePerformanceReader, "actions" | "prop" | "read">,
    id: string,
    site?: string,
  ): (filmSecond: number) => IAutoMovieRigidTransform {
    if (site === undefined && moves(performance, id))
      return (filmSecond: number) => subject(performance, id, filmSecond).root;
    return (filmSecond: number): IAutoMovieRigidTransform => {
      const result = performance.prop(id, { filmSecond }, site);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    };
  }

  /** Read a prop's world root or named site result without throwing on refusal. */
  export function site(
    performance: Pick<IAutoMoviePerformanceReader, "prop">,
    id: string,
    name: string,
  ): (filmSecond: number) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieError, null> {
    return (filmSecond: number) => performance.prop(id, { filmSecond }, name);
  }

  /** Read the world point of a named model site on an object that performs its own movement. */
  export function sitePoint(
    performance: IAutoMoviePerformanceReader,
    performer: string,
    name: string,
  ): (filmSecond: number) => IAutoMovieVector3 {
    const read = aim(performance, performer, { kind: "prop", subject: performer, point: name });
    return (filmSecond: number): IAutoMovieVector3 => read(filmSecond).point;
  }

  /**
   * Read a placed object's driven articulation travels at any film second. A
   * moving object's joints come from its subject row.
   */
  export function state(
    performance: Pick<IAutoMoviePerformanceReader, "actions" | "propPose" | "read">,
    id: string,
  ): (filmSecond: number) => Record<string, number> {
    if (moves(performance, id))
      return (filmSecond: number) => Object.fromEntries(
        subject(performance, id, filmSecond).travel.map(({ joint, value }) => [joint, value]),
      );
    return (filmSecond: number): Record<string, number> => {
      const result = performance.propPose(id, { filmSecond });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      const travels: Record<string, number> = {};
      for (const [key, value] of Object.entries(result.value.travels))
        if (value !== undefined) travels[key] = value;
      return travels;
    };
  }

  /**
   * Read the actions of one performer.
   *
   * `overlay === false` returns base-track actions, `overlay === true` returns
   * overlays, and omission returns all actions in authored order.
   */
  export function actions(
    performance: IAutoMoviePerformanceReader,
    performer: string,
    overlay?: boolean,
  ): readonly IAutoMoviePerformanceReader.IAction[] {
    return performance.actions.filter(
      (action) =>
        action.performer === performer &&
        (overlay === undefined || (action.overlay !== null) === overlay),
    );
  }

  /** Read the film second of a named event or anchor on one action. */
  export function eventTime(
    action: IAutoMoviePerformanceReader.IAction,
    name: string,
  ): number {
    const found =
      action.events.find((event) => event.name === name)?.filmSecond ??
      action.instants.find((instant) => instant.name === name)?.filmSecond;
    if (found === undefined)
      throw new Error(`Action "${action.program}" (${action.action}) has no event "${name}".`);
    return found;
  }

  /** Read the world point and outward normal of a performer's surface region or target. */
  export function aim(
    performance: IAutoMoviePerformanceReader,
    performer: string,
    target: IAutoMovieMotionTarget,
  ): (filmSecond: number) => { point: IAutoMovieVector3; normal: IAutoMovieVector3 } {
    return (filmSecond: number) => {
      const result = performance.aim(performer, target, { filmSecond });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    };
  }

  /** Read one world-space region point on a performer through the compiler's aim query. */
  export function regionPoint(
    performance: IAutoMoviePerformanceReader,
    performer: string,
    region: AutoMovieHumanoidRegion,
  ): (filmSecond: number) => IAutoMovieVector3 {
    const read = aim(performance, performer, { kind: "self", region });
    return (filmSecond: number): IAutoMovieVector3 => read(filmSecond).point;
  }

  /** Run the compiler's `humanVerdicts` audit on a prepared performance reader. */
  export function humanVerdicts(
    performance: IAutoMoviePerformanceReader,
    fps: number,
    interval?: IAutoMovieMotionInterval,
    display?: IAutoMovieCompilerMotion.IDisplayedCast,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<IAutoMovieMotionHumanVerdicts.IReport, IAutoMovieError, null> {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      return session.motion.humanVerdicts(
        performance,
        { numerator: fps, denominator: 1 },
        interval,
        display,
      );
    } finally {
      if (owned) session.close();
    }
  }

  /** Measure self and rigid penetration on a prepared performance reader. */
  export function penetration(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IPenetration,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieCompilerMotion.IDepths {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.motion.penetration(performance, request);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }

  /** Measure signed rigid gap on a prepared performance reader. */
  export function rigidGap(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IRigidGap,
    compiler?: AutoMovieCompiler,
  ): number {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.motion.rigidGap(performance, request);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }

  /** Read a body's physical measures through the compiler model service. */
  export function measure(
    body: string,
    id: string = body,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieBodyMeasure {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.model.product(PlaygroundBodies.source(body, id), { type: "measure" });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }

  /** Read a body's bone-local physical solids through the compiler model service. */
  export function solids(body: string, id: string = body, compiler?: AutoMovieCompiler) {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.model.product(PlaygroundBodies.source(body, id), { type: "solids" });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }

  /** Read a body's canonical humanoid skeleton through the compiler model service. */
  export function skeleton(body: string, id: string = body, compiler?: AutoMovieCompiler) {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.model.product(PlaygroundBodies.source(body, id), { type: "humanoid" });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value.skeleton;
    } finally {
      if (owned) session.close();
    }
  }

  /** Read a named humanoid material site in its carrying bone's rest frame via the compiler model service. */
  export function humanoidSite(
    body: string,
    siteName: AutoMovieHumanoidSocket | AutoMovieHumanoidRegion,
    id: string = body,
    compiler?: AutoMovieCompiler,
  ) {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.model.product(PlaygroundBodies.source(body, id), {
        type: "humanoidSite",
        site: siteName,
      });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }

  /** Project a body's compiler-measured heel, ball and toe sites onto any resolved bones (live or decoded). */
  export function prepareBoneFootSockets(
    body: string,
    side: AutoMovieHumanSide,
    id: string = body,
    compiler?: AutoMovieCompiler,
  ): (bones: IAutoMovieResolvedBones) => readonly { socket: "heel" | "ball" | "toe"; point: IAutoMovieVector3 }[] {
    const suffix = side === "left" ? "Left" : "Right";
    const sockets = ["heel", "ball", "toe"] as const;
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    const prepared = (() => {
      try {
        const result = session.model.prepareSites(
          PlaygroundBodies.source(body, id),
          sockets.map((socket) => `${socket}${suffix}` as AutoMovieHumanoidSocket),
        );
        if (!result.success)
          throw new Error(result.errors.map((error) => error.reason).join("\n"));
        return result.value;
      } finally {
        if (owned) session.close();
      }
    })();
    return (bones: IAutoMovieResolvedBones) => {
      const placed = prepared.read(bones);
      if (!placed.success)
        throw new Error(placed.errors.map((error) => error.reason).join("\n"));
      return sockets.map((socket, index) => ({
        socket,
        point: placed.value[index]!.point,
      }));
    };
  }

  /** Read a body's canonical rest bone world positions through the compiler rig service. */
  export function restPositions(
    body: string,
    id: string = body,
    compiler?: AutoMovieCompiler,
  ): readonly (IAutoMovieVector3 | undefined)[] {
    const source = PlaygroundBodies.source(body, id);
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const humanoid = session.model.product(source, { type: "humanoid" });
      if (!humanoid.success)
        throw new Error(humanoid.errors.map((error) => error.reason).join("\n"));
      const rig = session.motion.prepareRig({ skeleton: humanoid.value.skeleton });
      if (!rig.success)
        throw new Error(rig.errors.map((error) => error.reason).join("\n"));
      const rest = rig.value.read({
        pose: {
          skeleton: humanoid.value.skeleton.id,
          root: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          joints: [],
        },
      });
      if (!rest.success)
        throw new Error(rest.errors.map((error) => error.reason).join("\n"));
      const positions: (IAutoMovieVector3 | undefined)[] = [];
      for (const bone of rest.value.bones)
        positions[AutoMovieGeometryBoneIndex[bone.bone]] = bone.worldPosition;
      return positions;
    } finally {
      if (owned) session.close();
    }
  }

  /** Resolve a performer's body archetype id from a composition. */
  export function bodyOf(
    composition: Pick<IPlaygroundComposition, "performers">,
    subject: string,
  ): string {
    const performer = composition.performers.find((candidate) => candidate.subject === subject);
    if (performer === undefined)
      throw new Error(`Missing performer "${subject}" in composition.`);
    return performer.body;
  }

  /** Read a body's collider segments grouped by humanoid bone via the compiler model service. */
  export function colliderSegments(
    body: string,
    id: string = body,
    compiler?: AutoMovieCompiler,
  ): readonly {
    bone: AutoMovieHumanoidBone;
    offset: IAutoMovieVector3;
    rotation: IAutoMovieRigidTransform["rotation"];
    shapes: readonly IAutoMoviePhysicalShape[];
  }[] {
    const byBone = solids(body, id, compiler);
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const identity: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
    return (Object.entries(byBone) as [AutoMovieHumanoidBone, readonly IAutoMoviePhysicalShape[]][])
      .filter(([, shapes]) => shapes.length > 0)
      .map(([bone, shapes]) => ({ bone, offset: origin, rotation: identity, shapes }));
  }

  /** Bind a body's compiler collider segments to place them on any resolved world bones. */
  export function prepareColliderPlacement(
    body: string,
    id: string = body,
    segments?: ReturnType<typeof colliderSegments>,
    compiler?: AutoMovieCompiler,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => readonly { bone: AutoMovieHumanoidBone; pose: IAutoMovieRigidTransform; shapes: readonly IAutoMoviePhysicalShape[] }[] {
    const resolvedSegments = segments ?? colliderSegments(body, id, compiler);
    const entries = resolvedSegments.map(({ bone, shapes }) => ({
      bone,
      index: AutoMovieGeometryBoneIndex[bone],
      shapes,
    }));
    return (bones: IAutoMovieResolvedBones) => {
      const placed: {
        bone: AutoMovieHumanoidBone;
        pose: IAutoMovieRigidTransform;
        shapes: readonly IAutoMoviePhysicalShape[];
      }[] = [];
      for (const { bone, index, shapes } of entries) {
        const resolved = bones[index];
        if (resolved === undefined) continue;
        placed.push({
          bone,
          pose: { position: resolved.worldPosition, rotation: resolved.worldRotation },
          shapes,
        });
      }
      return placed;
    };
  }

  /** Bind a compiler-measured humanoid material site once via `compiler.model.prepareSites`. */
  export function prepareBoneSite(
    body: string,
    siteName: AutoMovieHumanoidSocket | AutoMovieHumanoidRegion,
    id: string = body,
    compiler?: AutoMovieCompiler,
  ): {
    site: IAutoMovieModelProducts.IHumanoidSite;
    at: (bones: IAutoMovieResolvedBones) => { point: IAutoMovieVector3; normal: IAutoMovieVector3 };
  } {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    const prepared = (() => {
      try {
        const result = session.model.prepareSites(
          PlaygroundBodies.source(body, id),
          [siteName],
        );
        if (!result.success)
          throw new Error(result.errors.map((error) => error.reason).join("\n"));
        return result.value;
      } finally {
        if (owned) session.close();
      }
    })();
    return {
      site: prepared.sites[0]!,
      at(bones: IAutoMovieResolvedBones) {
        const placed = prepared.read(bones);
        if (!placed.success)
          throw new Error(placed.errors.map((error) => error.reason).join("\n"));
        const { point, normal } = placed.value[0]!;
        return { point, normal };
      },
    };
  }

  /** Resolve a cue track or action instant on the performance clock via the compiler SDK. */
  export function instant(
    performance: IAutoMoviePerformanceReader,
    of: string,
    event: string,
    index: number = 0,
  ): number {
    const cue = performance.cues.find(
      (candidate) => candidate.track === of && candidate.event === event && candidate.index === index,
    );
    if (cue !== undefined) return cue.filmSecond;
    const matched = performance.events.filter(
      (candidate) => candidate.anchor === of && candidate.name === event,
    );
    const found = matched[index];
    if (found !== undefined) return found.filmSecond;
    const action = performance.actions.find((candidate) => candidate.action === of);
    if (action !== undefined) {
      const anchor = action.instants.find((item) => item.name === event);
      if (anchor !== undefined) return anchor.filmSecond;
    }
    throw new Error(`No instant "${of}:${event}[${index}]" on performance.`);
  }
}
