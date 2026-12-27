import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieError,
  IAutoMoviePartClearance,
  IAutoMoviePartFrame,
  IAutoMoviePartPlay,
  IAutoMoviePartPose,
  IAutoMoviePartUndecided,
  IAutoMoviePartWorld,
  IAutoMovieResult,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { finding } from "../../diagnostics/finding";
import type { ICreatePartPlayProps } from "./ICreatePartPlayProps";

const DEG_TO_RAD: number = Math.PI / 180;

/**
 * Prepare a revision-pinned playback handle backed by `AutoMovieKinematicsMotionPlaying`.
 *
 * Performs all reader preparation and link/coordinate indexing once up front so `sample()`
 * and `world()` perform zero solving and retain the snapshot through edits, eviction and
 * session close until `close()` releases it.
 */
export function createPartPlay(
  props: ICreatePartPlayProps,
): IAutoMoviePartPlay {
  const preparedMotion = AutoMovieKinematicsMotionPlaying.prepare({
    motion: props.motion,
  });
  const motionReader: IAutoMovieCompilerReader<
    AutoMovieKinematicsMotionPlaying.IRead,
    IAutoMovieStagedSample
  > = preparedMotion.value;

  const bodyIndexById: Map<string, number> = new Map();
  for (let i: number = 0; i < props.motion.bodies.length; ++i) {
    bodyIndexById.set(props.motion.bodies[i]!.id, i);
  }
  const targetBodyIndex: number = bodyIndexById.get(props.targetBody) ?? -1;
  const targetRig =
    targetBodyIndex >= 0 ? props.motion.bodies[targetBodyIndex]!.rig : null;

  const linkIndexByName: Map<string, number> = new Map();
  if (targetRig !== null) {
    for (let i: number = 0; i < targetRig.links.length; ++i) {
      linkIndexByName.set(targetRig.links[i]!.id, i);
    }
  }

  const coordByControl: Map<string, number> = new Map();
  if (targetRig !== null) {
    for (const ctrlName of props.request.controls) {
      const ctrl = props.targetCompiled.controls[ctrlName];
      if (ctrl === undefined) continue;
      const idx: number = targetRig.coordinates.findIndex(
        (coord) =>
          coord.of === ctrl.target &&
          (ctrl.axisId === undefined || coord.axis === ctrl.axisId),
      );
      if (idx >= 0) {
        coordByControl.set(ctrlName, idx);
      }
    }
  }

  const attachmentByRelationIndex: Map<
    number,
    { readonly support: string; readonly base: string }
  > = new Map();
  if (props.attachmentMetadata !== undefined) {
    for (let i: number = 0; i < props.motion.relations.length; ++i) {
      const rel = props.motion.relations[i]!;
      const relId: string | undefined = rel.statement.path.at(-1);
      if (relId !== undefined) {
        const meta = props.attachmentMetadata.get(relId);
        if (meta !== undefined) attachmentByRelationIndex.set(i, meta);
      }
    }
  }

  interface IActiveState {
    readonly motionReader: typeof motionReader;
    readonly motion: IAutoMovieStagedMotion;
    readonly targetCompiled: IAutoMovieGeometryPartCompiled;
    readonly checkClearance?: ICreatePartPlayProps["checkClearance"];
  }

  let active: IActiveState | null = {
    motionReader,
    motion: props.motion,
    targetCompiled: props.targetCompiled,
    checkClearance: props.checkClearance,
  };

  const { revision, duration, request, targetBody } = props;

  function effectiveSide(
    seconds: number,
    side?: AutoMovieCompilerSide,
  ): AutoMovieCompilerSide {
    if (seconds === 0) return "right";
    if (seconds === duration) return "left";
    return side ?? "right";
  }

  return {
    revision,

    sample(
      seconds: number,
      side?: AutoMovieCompilerSide,
    ): IAutoMovieResult<
      IAutoMoviePartPose,
      IAutoMovieError,
      IAutoMoviePartPose | null
    > {
      if (active === null) {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "stale",
              [],
              [],
              targetBody,
              "An open part-model playback handle",
              "This part-model playback handle was closed.",
              "Stage a fresh playback handle from an open compiler session.",
            ),
          ],
        };
      }
      if (seconds >= 0 && seconds <= duration) {
        // Sample instant inside closed playback interval [0, duration].
      } else {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "range",
              ["seconds"],
              [],
              seconds,
              `A playback instant within [0, ${duration}] seconds`,
              `Requested sample time ${seconds} s lies outside [0, ${duration}] s.`,
              `Sample within [0, ${duration}] seconds.`,
            ),
          ],
        };
      }

      const raw: IAutoMovieStagedSample = active.motionReader.read({
        second: seconds,
        side: effectiveSide(seconds, side),
        rates: false,
      });
      const state =
        targetBodyIndex >= 0 ? raw.bodies[targetBodyIndex] : undefined;
      if (state === undefined || state.type !== "present") {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "missing",
              ["body"],
              [],
              targetBody,
              "A present staged body at the requested instant",
              `Body "${targetBody}" is absent at ${seconds} s.`,
              "Sample while the target body exists in the staging.",
            ),
          ],
        };
      }

      const invRoot: IAutoMovieTransform = invertRigid(
        frameAt(state.frames, 0),
      );
      const outPorts: Record<string, IAutoMoviePartFrame> = {};
      for (const portName of request.ports) {
        const port = active.targetCompiled.ports[portName];
        if (port === undefined) continue;
        const linkIdx: number = linkIndexByName.get(port.link) ?? 0;
        const linkWorld: IAutoMovieTransform = frameAt(state.frames, linkIdx);
        const linkInModel: IAutoMovieTransform =
          AutoMovieGeometryTransform.compose(invRoot, linkWorld);
        const portInModel: IAutoMovieTransform =
          AutoMovieGeometryTransform.compose(linkInModel, port.frame);
        outPorts[portName] = toPartFrame(portInModel);
      }

      const outValues: Record<string, number> = {};
      for (const ctrlName of request.controls) {
        const index: number | undefined = coordByControl.get(ctrlName);
        if (index !== undefined) {
          outValues[ctrlName] = state.values[index]!;
        } else {
          const ctrl = active.targetCompiled.controls[ctrlName];
          outValues[ctrlName] = ctrl?.home ?? 0;
        }
      }

      return {
        success: true,
        value: { ports: outPorts, values: outValues },
      };
    },

    world(
      body: string,
      seconds: number,
      side?: AutoMovieCompilerSide,
    ): IAutoMovieResult<IAutoMoviePartWorld, IAutoMovieError, null> {
      if (active === null) {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "stale",
              [],
              [],
              body,
              "An open part-model playback handle",
              "This part-model playback handle was closed.",
              "Stage a fresh playback handle from an open compiler session.",
            ),
          ],
        };
      }
      const bodyIdx: number | undefined = bodyIndexById.get(body);
      if (bodyIdx === undefined) {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "reference",
              ["body"],
              [],
              body,
              "A body present in this playback",
              `Unknown body "${body}" in playback handle.`,
              "Query a body declared in the staged performance or scene.",
            ),
          ],
        };
      }
      if (seconds >= 0 && seconds <= duration) {
        // Sample instant inside [0, duration].
      } else {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "range",
              ["seconds"],
              [],
              seconds,
              `A playback instant within [0, ${duration}] seconds`,
              `Requested world time ${seconds} s lies outside [0, ${duration}] s.`,
              `Query within [0, ${duration}] seconds.`,
            ),
          ],
        };
      }

      const resolvedSide: AutoMovieCompilerSide = effectiveSide(seconds, side);
      const raw: IAutoMovieStagedSample = active.motionReader.read({
        second: seconds,
        side: resolvedSide,
        rates: true,
      });
      const state = raw.bodies[bodyIdx];
      if (state === undefined || state.type !== "present") {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "missing",
              ["body"],
              [],
              body,
              "A present staged body at the requested instant",
              `Body "${body}" is absent at ${seconds} s.`,
              "Query while the body exists in the staging.",
            ),
          ],
        };
      }

      const rootFrame: IAutoMoviePartFrame = {
        xyz: [state.frames[0]!, state.frames[1]!, state.frames[2]!],
        xyzw: [
          state.frames[3]!,
          state.frames[4]!,
          state.frames[5]!,
          state.frames[6]!,
        ],
      };
      const v: Float64Array | null = state.velocities;
      const metresPerSecond: readonly [number, number, number] =
        v !== null ? [v[0]!, v[1]!, v[2]!] : [0, 0, 0];
      const radiansPerSecond: readonly [number, number, number] =
        v !== null
          ? [v[3]! * DEG_TO_RAD, v[4]! * DEG_TO_RAD, v[5]! * DEG_TO_RAD]
          : [0, 0, 0];

      let support: string | undefined;
      for (let i: number = 0; i < raw.relations.length; ++i) {
        const relIndex: number = raw.relations[i]!;
        const meta = attachmentByRelationIndex.get(relIndex);
        if (meta !== undefined && meta.base === body) {
          support = meta.support;
          break;
        }
      }
      if (support === undefined) {
        const bodyMotion = active.motion.bodies[bodyIdx]!;
        for (const placement of bodyMotion.placements) {
          const inInterval: boolean =
            resolvedSide === "left"
              ? seconds > placement.interval.start &&
                seconds <= placement.interval.end
              : seconds >= placement.interval.start &&
                seconds < placement.interval.end;
          if (inInterval && placement.type === "held") {
            const holder = active.motion.bodies[placement.body];
            if (holder !== undefined) support = holder.id;
            break;
          }
        }
      }

      return {
        success: true,
        value: {
          frame: rootFrame,
          metresPerSecond,
          radiansPerSecond,
          ...(support === undefined ? {} : { support }),
        },
      };
    },

    clearance(
      input: IAutoMoviePartPlay.IClearanceInput,
    ): IAutoMovieResult<
      IAutoMoviePartClearance,
      IAutoMovieError,
      IAutoMoviePartUndecided | null
    > {
      if (active === null) {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "stale",
              [],
              [],
              targetBody,
              "An open part-model playback handle",
              "This part-model playback handle was closed.",
              "Stage a fresh playback handle from an open compiler session.",
            ),
          ],
        };
      }
      if (active.checkClearance !== undefined) {
        return active.checkClearance(input);
      }
      return {
        success: false,
        value: null,
        errors: [
          finding(
            "reference",
            ["path"],
            [],
            input.path.join("/"),
            "An opening declared in a staged space",
            "No space openings are present in this fixed-root playback handle.",
            "Use compiler.parts.scene() with a composed space containing openings to query moving clearance.",
          ),
        ],
      };
    },

    close(): void {
      active = null;
    },
  };
}

function frameAt(frames: Float64Array, index: number): IAutoMovieTransform {
  const offset: number = index * 7;
  return {
    translation: {
      x: frames[offset]!,
      y: frames[offset + 1]!,
      z: frames[offset + 2]!,
    },
    rotation: {
      x: frames[offset + 3]!,
      y: frames[offset + 4]!,
      z: frames[offset + 5]!,
      w: frames[offset + 6]!,
    },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function invertRigid(frame: IAutoMovieTransform): IAutoMovieTransform {
  const r = frame.rotation;
  const invRot = { x: -r.x, y: -r.y, z: -r.z, w: r.w };
  const t = AutoMovieGeometryQuaternion.rotateVector(invRot, frame.translation);
  return {
    translation: { x: -t.x, y: -t.y, z: -t.z },
    rotation: invRot,
    scale: { x: 1, y: 1, z: 1 },
  };
}

function toPartFrame(frame: IAutoMovieTransform): IAutoMoviePartFrame {
  return {
    xyz: [frame.translation.x, frame.translation.y, frame.translation.z],
    xyzw: [
      frame.rotation.x,
      frame.rotation.y,
      frame.rotation.z,
      frame.rotation.w,
    ],
  };
}
