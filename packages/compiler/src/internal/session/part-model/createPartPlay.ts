import {
  AutoMovieGeometryEnvironment,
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
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { finding } from "../../diagnostics/finding";
import type { ICreatePartPlayProps } from "./ICreatePartPlayProps";

const DEG_TO_RAD: number = Math.PI / 180;

type MotionReader = IAutoMovieCompilerReader<
  AutoMovieKinematicsMotionPlaying.IRead,
  IAutoMovieStagedSample
>;

/**
 * Prepare a revision-pinned playback handle backed by `AutoMovieKinematicsMotionPlaying`.
 *
 * Prepares per-body readers lazily narrowed to the requested body (and its holders) so
 * `sample()` and `world()` evaluate zero unrelated bodies, perform zero solving, and
 * retain the snapshot through edits, eviction and session close until `close()` releases it.
 */
export function createPartPlay(
  props: ICreatePartPlayProps,
): IAutoMoviePartPlay {
  const bodyIndexById: Map<string, number> = new Map();
  for (let i: number = 0; i < props.motion.bodies.length; ++i) {
    bodyIndexById.set(props.motion.bodies[i]!.id, i);
  }
  const targetBodyIndex: number = bodyIndexById.get(props.targetBody) ?? -1;
  const { attachmentMetadata } = props;
  const controls = [...new Set(props.request.controls)];
  const ports = [...new Set(props.request.ports)];

  // Preindex riding place ancestor chains ONCE at play preparation so `world()` never
  // rebuilds layouts or scans unrelated riding places per sampled instant (#8811).
  const ridingChainsById: ReadonlyMap<
    string,
    readonly ICreatePartPlayProps.IRidingPlace[]
  > = (() => {
    const out = new Map<string, readonly ICreatePartPlayProps.IRidingPlace[]>();
    const places = props.ridingPlaces;
    if (!places || places.length === 0) return out;
    const byId = new Map<string, ICreatePartPlayProps.IRidingPlace>();
    for (const p of places) byId.set(p.id, p);
    for (const p of places) {
      const chain: ICreatePartPlayProps.IRidingPlace[] = [];
      let cur: ICreatePartPlayProps.IRidingPlace | undefined = p;
      while (cur !== undefined) {
        chain.push(cur);
        cur = cur.parent !== null ? byId.get(cur.parent) : undefined;
      }
      chain.reverse();
      out.set(p.id, chain);
    }
    return out;
  })();

  interface IActiveState {
    readonly readers: Map<number, MotionReader>;
    readonly motion: IAutoMovieStagedMotion;
    readonly targetCompiled: IAutoMovieGeometryPartCompiled;
    pose?: ReturnType<typeof bindPose>;
    readonly checkClearance: ICreatePartPlayProps["checkClearance"];
  }

  let active: IActiveState | null = {
    readers: new Map(),
    motion: props.motion,
    targetCompiled: props.targetCompiled,
    checkClearance: props.checkClearance,
  };

  function readerFor(state: IActiveState, bodyIndex: number): MotionReader {
    let reader: MotionReader | undefined = state.readers.get(bodyIndex);
    if (reader === undefined) {
      reader = AutoMovieKinematicsMotionPlaying.prepare({
        motion: state.motion,
        bodies: Int32Array.of(bodyIndex),
      }).value;
      state.readers.set(bodyIndex, reader);
    }
    return reader;
  }

  const { revision, duration, targetBody } = props;

  // A world or clearance reader never asks for this projection. Bind once
  // on the first present sample and release it together with the motion.
  function bindPose(state: IActiveState) {
    const { rig } = state.motion.bodies[targetBodyIndex]!;
    const pending = new Map<string, Map<string | undefined, number>>();
    for (const name of controls) {
      const control = state.targetCompiled.controls[name];
      if (!control) continue;
      const { target, axisId } = control;
      let byAxis = pending.get(target);
      if (!byAxis) pending.set(target, byAxis = new Map());
      byAxis.set(axisId, -1);
    }
    let remaining = 0;
    for (const axes of pending.values()) remaining += axes.size;
    for (let i = 0; remaining && i < rig.coordinates.length; ++i) {
      const coord = rig.coordinates[i]!;
      const byAxis = pending.get(coord.of);
      if (!byAxis) continue;
      if (byAxis.get(undefined) === -1) {
        byAxis.set(undefined, i);
        --remaining;
      }
      if (coord.axis !== null && byAxis.get(coord.axis) === -1) {
        byAxis.set(coord.axis, i);
        --remaining;
      }
    }
    const values = controls.map((name) => {
      const ctrl = state.targetCompiled.controls[name];
      const index = ctrl ? pending.get(ctrl.target)?.get(ctrl.axisId) : undefined;
      return { name, index: index ?? -1, home: ctrl?.home ?? 0 };
    });
    const links = new Map<string, number>();
    if (ports.length)
      for (const [index, link] of rig.links.entries()) links.set(link.id, index);
    const frames = ports.flatMap((name) => {
      const port = state.targetCompiled.ports[name];
      return port ? [{ name, link: links.get(port.link) ?? 0, frame: port.frame }] : [];
    });
    return { frames, values };
  }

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

      const state =
        targetBodyIndex >= 0
          ? readerFor(active, targetBodyIndex).read({
              second: seconds,
              side: effectiveSide(seconds, side),
              rates: false,
            }).bodies[targetBodyIndex]
          : undefined;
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

      const pose = active.pose ??= bindPose(active);
      const outPorts: Record<string, IAutoMoviePartFrame> = {};
      if (pose.frames.length) {
        const invRoot = invertRigid(frameAt(state.frames, 0));
        const placed = new Map<number, IAutoMovieTransform>();
        for (const { name, link, frame } of pose.frames) {
          let transform = placed.get(link);
          if (!transform) {
            transform = AutoMovieGeometryTransform.compose(invRoot, frameAt(state.frames, link));
            placed.set(link, transform);
          }
          outPorts[name] = toPartFrame(AutoMovieGeometryTransform.compose(transform, frame));
        }
      }
      const outValues: Record<string, number> = {};
      for (const { name, index, home } of pose.values)
        outValues[name] = index < 0 ? home : state.values[index]!;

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
      const ridingChain =
        bodyIdx === undefined ? ridingChainsById.get(body) : undefined;
      if (bodyIdx === undefined && ridingChain === undefined) {
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "reference",
              ["body"],
              [],
              body,
              "A body or riding place present in this playback",
              `Unknown body "${body}" in playback handle.`,
              "Query a body or riding place declared in the staged performance or scene.",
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
      if (ridingChain !== undefined) {
        let missingCarrier: string | undefined;
        let support: string | undefined;
        let carrierOrigin: { readonly x: number; readonly y: number; readonly z: number } | undefined;
        let carrierLinear: readonly [number, number, number] = [0, 0, 0];
        let carrierAngular: readonly [number, number, number] = [0, 0, 0];
        const composedById = new Map<string, IAutoMovieRigidTransform>();
        const metaById = new Map<string, ICreatePartPlayProps.IRidingPlace>();
        for (const item of ridingChain) metaById.set(item.id, item);

        const worldMap = AutoMovieGeometryEnvironment.poseRidingPlaces(
          ridingChain,
          (node): IAutoMovieRigidTransform => {
            const meta = metaById.get(node.id)!;
            if (meta.carrierBody === null) {
              return meta.staticCarrierFrame;
            }
            const cIdx = bodyIndexById.get(meta.carrierBody);
            if (cIdx === undefined) {
              missingCarrier = meta.carrierBody;
              return meta.staticCarrierFrame;
            }
            const cSample = readerFor(active!, cIdx).read({
              second: seconds,
              side: resolvedSide,
              rates: true,
            }).bodies[cIdx];
            if (cSample === undefined || cSample.type !== "present") {
              missingCarrier = meta.carrierBody;
              return meta.staticCarrierFrame;
            }
            const linkIdx = meta.carrierLinkIndex >= 0 ? meta.carrierLinkIndex : 0;
            const linkWorld = frameAt(cSample.frames, linkIdx);
            const carrierWorldTransform =
              meta.carrierPortLocal !== null
                ? AutoMovieGeometryTransform.compose(linkWorld, meta.carrierPortLocal)
                : linkWorld;
            const carrierWorld: IAutoMovieRigidTransform = {
              position: carrierWorldTransform.translation,
              rotation: carrierWorldTransform.rotation,
            };
            support = meta.carrierBody;
            carrierOrigin = linkWorld.translation;
            const cv = cSample.velocities;
            if (cv !== null && linkIdx * 6 + 5 < cv.length) {
              const vo = linkIdx * 6;
              carrierLinear = [cv[vo]!, cv[vo + 1]!, cv[vo + 2]!];
              carrierAngular = [
                cv[vo + 3]! * DEG_TO_RAD,
                cv[vo + 4]! * DEG_TO_RAD,
                cv[vo + 5]! * DEG_TO_RAD,
              ];
            } else {
              carrierLinear = [0, 0, 0];
              carrierAngular = [0, 0, 0];
            }
            if (node.parent === null) {
              composedById.set(
                node.id,
                toRigid(
                  AutoMovieGeometryTransform.compose(
                    carrierWorldTransform,
                    fromRigid(node.restOffset),
                  ),
                ),
              );
              return carrierWorld;
            }
            const parentWorld = composedById.get(node.parent);
            const carrierInParent =
              parentWorld !== undefined
                ? toRigid(
                    AutoMovieGeometryTransform.compose(
                      invertRigid(fromRigid(parentWorld)),
                      carrierWorldTransform,
                    ),
                  )
                : carrierWorld;
            composedById.set(
              node.id,
              toRigid(
                AutoMovieGeometryTransform.compose(
                  carrierWorldTransform,
                  fromRigid(node.restOffset),
                ),
              ),
            );
            return carrierInParent;
          },
        );
        if (missingCarrier !== undefined) {
          return {
            success: false,
            value: null,
            errors: [
              finding(
                "missing",
                ["body"],
                [],
                missingCarrier,
                "A present carrying body at the requested instant",
                `Carrying body "${missingCarrier}" for riding place "${body}" is absent at ${seconds} s.`,
                "Query while the carrying body exists in the staging.",
              ),
            ],
          };
        }
        const resolved = worldMap.get(body)!;
        let metresPerSecond: readonly [number, number, number] = carrierLinear;
        if (carrierOrigin !== undefined) {
          const rx = resolved.position.x - carrierOrigin.x;
          const ry = resolved.position.y - carrierOrigin.y;
          const rz = resolved.position.z - carrierOrigin.z;
          const [wx, wy, wz] = carrierAngular;
          metresPerSecond = [
            carrierLinear[0] + (wy * rz - wz * ry),
            carrierLinear[1] + (wz * rx - wx * rz),
            carrierLinear[2] + (wx * ry - wy * rx),
          ];
        }
        return {
          success: true,
          value: {
            frame: {
              xyz: [resolved.position.x, resolved.position.y, resolved.position.z],
              xyzw: [
                resolved.rotation.x,
                resolved.rotation.y,
                resolved.rotation.z,
                resolved.rotation.w,
              ],
            },
            metresPerSecond,
            radiansPerSecond: carrierAngular,
            ...(support === undefined ? {} : { support }),
          },
        };
      }

      const raw: IAutoMovieStagedSample = readerFor(active, bodyIdx!).read({
        second: seconds,
        side: resolvedSide,
        rates: true,
      });
      const state = raw.bodies[bodyIdx!];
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
      if (attachmentMetadata?.size)
        for (const index of raw.relations) {
          const { path } = active.motion.relations[index]!.statement;
          if (path.length !== 1) continue;
          const meta = attachmentMetadata.get(path[0]!);
          if (meta?.base === body) {
            support = meta.support;
            break;
          }
        }
      if (support === undefined) {
        const bodyMotion = active.motion.bodies[bodyIdx!]!;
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
      return active.checkClearance(input, bodyIndexById);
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

function fromRigid(frame: IAutoMovieRigidTransform): IAutoMovieTransform {
  return {
    translation: frame.position,
    rotation: frame.rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
}

function toRigid(frame: IAutoMovieTransform): IAutoMovieRigidTransform {
  return {
    position: frame.translation,
    rotation: frame.rotation,
  };
}
