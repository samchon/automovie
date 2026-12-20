import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerMotion,
  IAutoMovieError,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTarget,
  IAutoMoviePerformanceReader,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";

/**
 * Thin compiler-SDK readers over an `IAutoMoviePerformanceReader` for gallery
 * takes and checks. Keeps world-frame composition, action lookup and on-demand
 * compiler queries consistent without introducing local algorithms.
 */
export namespace readPerformance {
  /** Read one sample on the performance clock, throwing on compiler failure. */
  export function sample(
    performance: IAutoMoviePerformanceReader,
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
    performance: IAutoMoviePerformanceReader,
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

  /** Read a prop's world root or named site transform at any film second. */
  export function prop(
    performance: IAutoMoviePerformanceReader,
    id: string,
    site?: string,
  ): (filmSecond: number) => IAutoMovieRigidTransform {
    return (filmSecond: number): IAutoMovieRigidTransform => {
      const result = performance.prop(id, { filmSecond }, site);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    };
  }

  /** Read a prop's world root or named site result without throwing on refusal. */
  export function site(
    performance: IAutoMoviePerformanceReader,
    id: string,
    name: string,
  ): (filmSecond: number) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieError, null> {
    return (filmSecond: number) => performance.prop(id, { filmSecond }, name);
  }

  /** Read a prop's driven articulation travels at any film second. */
  export function state(
    performance: IAutoMoviePerformanceReader,
    id: string,
  ): (filmSecond: number) => Record<string, number> {
    return (filmSecond: number): Record<string, number> => {
      const result = performance.propPose(id, { filmSecond });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return { ...result.value.travels };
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

  /** Read an oriented material site frame on a performer through `compiler.motion.frame`. */
  export function siteFrame(
    performance: IAutoMoviePerformanceReader,
    performer: string,
    siteName: AutoMovieHumanoidSocket | AutoMovieHumanoidRegion,
  ): (filmSecond: number) => IAutoMovieRigidTransform {
    return (filmSecond: number): IAutoMovieRigidTransform => {
      const compiler = new AutoMovieCompiler();
      try {
        const result = compiler.motion.frame(
          performance,
          performer,
          { type: "site", entity: performer, site: siteName },
          { filmSecond },
        );
        if (!result.success)
          throw new Error(result.errors.map((error) => error.reason).join("\n"));
        return result.value;
      } finally {
        compiler.close();
      }
    };
  }

  /** Read the three plantar foot sites (heel, ball, toe) in world space. */
  export function footSockets(
    performance: IAutoMoviePerformanceReader,
    performer: string,
    side: AutoMovieHumanSide,
  ): (filmSecond: number) => readonly { socket: "heel" | "ball" | "toe"; point: IAutoMovieVector3; frame: IAutoMovieRigidTransform }[] {
    const suffix = side === "left" ? "Left" : "Right";
    const names: readonly (readonly ["heel" | "ball" | "toe", AutoMovieHumanoidSocket])[] = [
      ["heel", `heel${suffix}` as AutoMovieHumanoidSocket],
      ["ball", `ball${suffix}` as AutoMovieHumanoidSocket],
      ["toe", `toe${suffix}` as AutoMovieHumanoidSocket],
    ];
    return (filmSecond: number) => {
      const compiler = new AutoMovieCompiler();
      try {
        return names.map(([socket, siteName]) => {
          const result = compiler.motion.frame(
            performance,
            performer,
            { type: "site", entity: performer, site: siteName },
            { filmSecond },
          );
          if (!result.success)
            throw new Error(result.errors.map((error) => error.reason).join("\n"));
          return { socket, point: result.value.position, frame: result.value };
        });
      } finally {
        compiler.close();
      }
    };
  }

  /** Run the compiler's `humanVerdicts` audit on a prepared performance reader. */
  export function humanVerdicts(
    performance: IAutoMoviePerformanceReader,
    fps: number,
    interval?: IAutoMovieMotionInterval,
  ): IAutoMovieResult<IAutoMovieMotionHumanVerdicts.IReport, IAutoMovieError, null> {
    const compiler = new AutoMovieCompiler();
    try {
      return compiler.motion.humanVerdicts(
        performance,
        { numerator: fps, denominator: 1 },
        interval,
      );
    } finally {
      compiler.close();
    }
  }

  /** Measure self and rigid penetration on a prepared performance reader. */
  export function penetration(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IPenetration,
  ): IAutoMovieCompilerMotion.IDepths {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.motion.penetration(performance, request);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      compiler.close();
    }
  }

  /** Measure signed rigid gap on a prepared performance reader. */
  export function rigidGap(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IRigidGap,
  ): number {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.motion.rigidGap(performance, request);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      compiler.close();
    }
  }

  /** Read a body's physical measures through the compiler model service. */
  export function measure(body: string, id: string = body): IAutoMovieBodyMeasure {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.product(PlaygroundBodies.source(body, id), { type: "measure" });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      compiler.close();
    }
  }

  /** Read a body's bone-local physical solids through the compiler model service. */
  export function solids(body: string, id: string = body) {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.product(PlaygroundBodies.source(body, id), { type: "solids" });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      compiler.close();
    }
  }

  /** Read a body's canonical humanoid skeleton through the compiler model service. */
  export function skeleton(body: string, id: string = body) {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.model.product(PlaygroundBodies.source(body, id), { type: "humanoid" });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value.skeleton;
    } finally {
      compiler.close();
    }
  }
}
