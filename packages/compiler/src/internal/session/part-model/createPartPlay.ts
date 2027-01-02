import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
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
import { setOwnProperty } from "../../records/setOwnProperty";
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

  interface IRide {
    readonly place: ICreatePartPlayProps.IRidingPlace;
    chain?: readonly ICreatePartPlayProps.IRidingPlace[];
    stationary?: IAutoMovieRigidTransform;
  }

  // Index each place once. Copying every ancestor path here costs quadratic
  // space for nested decks, even when only the outer deck is ever sampled.
  function indexRides(places: ICreatePartPlayProps["ridingPlaces"]): ReadonlyMap<string, IRide> | undefined {
    if (!places?.length) return undefined;
    const index = new Map<string, IRide>();
    for (const place of places) index.set(place.id, { place });
    return index;
  }

  function ridingChain(rides: ReadonlyMap<string, IRide>, ride: IRide): readonly ICreatePartPlayProps.IRidingPlace[] {
    if (ride.chain !== undefined) return ride.chain;
    const chain = [ride.place];
    let parent = ride.place.parent;
    while (parent !== null) {
      const ancestor = rides.get(parent);
      if (ancestor === undefined) break;
      chain.push(ancestor.place);
      parent = ancestor.place.parent;
    }
    ride.chain = chain.reverse();
    return ride.chain;
  }

  interface IActiveState {
    readonly rides: ReadonlyMap<string, IRide> | undefined;
    readonly readers: Map<number, MotionReader>;
    readonly motion: IAutoMovieStagedMotion;
    readonly targetCompiled: IAutoMovieGeometryPartCompiled;
    pose?: ReturnType<typeof bindPose>;
    world?: {
      readonly body: number;
      readonly second: number;
      readonly side: AutoMovieCompilerSide;
      readonly frames: Float64Array;
      readonly velocities: Float64Array | null;
      readonly relations: Int32Array;
    };
    readonly checkClearance: ICreatePartPlayProps["checkClearance"];
  }

  let active: IActiveState | null = {
    rides: indexRides(props.ridingPlaces),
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

  // A deck and each of its riding places ask for the same carrier at a
  // displayed instant. Keep one private rated reading, dropping loose meshes,
  // coordinate arrays and unrelated body slots before the next request.
  function worldAt(
    state: IActiveState,
    body: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): IActiveState["world"] {
    const last = state.world;
    if (last && last.body === body && Object.is(last.second, second) && last.side === side)
      return last;
    const sample = readerFor(state, body).read({ second, side, rates: true });
    const current = sample.bodies[body];
    if (current?.type !== "present") return undefined;
    const { frames, velocities } = current;
    const reading = { body, second, side, frames, velocities, relations: sample.relations };
    state.world = reading;
    return reading;
  }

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
    // A root port is already in the requested frame. For every other link
    // bind one slot, keeping the ports in request order even across links.
    const slots = new Map<string, number>();
    const frames = ports.flatMap((name) => {
      const port = state.targetCompiled.ports[name];
      if (!port) return [];
      const frame = toRigid(port.frame);
      let slot: number | undefined;
      if (port.link !== state.targetCompiled.rootLink) {
        slot = slots.get(port.link);
        if (slot === undefined) {
          slot = slots.size;
          slots.set(port.link, slot);
        }
      }
      return [{
        name, slot,
        frame: slot === undefined
          ? { position: frame.position, rotation: AutoMovieGeometryQuaternion.normalize(frame.rotation) }
          : frame,
      }];
    });
    const links = new Array<number>(slots.size).fill(0);
    let unbound = slots.size;
    for (let i = 0; unbound && i < rig.links.length; ++i) {
      const slot = slots.get(rig.links[i]!.id);
      if (slot === undefined) continue;
      links[slot] = i;
      --unbound;
    }
    return { frames, links, values };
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

      active.pose ??= bindPose(active);
      const pose = active.pose;
      const outPorts: Record<string, IAutoMoviePartFrame> = {};
      let project: ReturnType<typeof AutoMovieGeometryRigidTransform.prepareCompose>[] | undefined;
      if (pose.links.length) {
        const relativeToRoot = AutoMovieGeometryRigidTransform.prepareRelative(
          toRigid(frameAt(state.frames, 0)),
        );
        project = pose.links.map((link) =>
          AutoMovieGeometryRigidTransform.prepareCompose(relativeToRoot(toRigid(frameAt(state.frames, link)))),
        );
      }
      for (const { name, slot, frame } of pose.frames) {
        const { position, rotation } = slot === undefined ? frame : project![slot]!(frame);
        setOwnProperty(outPorts, name, {
          xyz: [position.x, position.y, position.z],
          xyzw: [rotation.x, rotation.y, rotation.z, rotation.w],
        } satisfies IAutoMoviePartFrame);
      }
      const outValues: Record<string, number> = {};
      for (const { name, index, home } of pose.values)
        setOwnProperty(outValues, name, index < 0 ? home : state.values[index]!);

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
      const { rides } = active;
      const ride = bodyIdx === undefined ? rides?.get(body) : undefined;
      if (bodyIdx === undefined && ride === undefined) {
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
      if (rides !== undefined && ride !== undefined) {
        let missingCarrier: string | undefined;
        let support: string | undefined;
        let carrierOrigin: { readonly x: number; readonly y: number; readonly z: number } | undefined;
        let carrierLinear: readonly [number, number, number] = [0, 0, 0];
        let carrierAngular: readonly [number, number, number] = [0, 0, 0];

        // Compose each riding link exactly once via Geometry's single-pass `poseRidingPlaces`
        // callback: static carriers return parent-relative rest frames, while dynamic carriers
        // return `{ frame, absolute: true }` so Geometry multiplies `carrierWorld * restOffset` once.
        const resolved = ride.stationary ?? AutoMovieGeometryEnvironment.poseRidingPlaces(
          ridingChain(rides, ride),
          (node): AutoMovieGeometryEnvironment.RidingPlaceCarrierFrame => {
            const meta = rides.get(node.id)!.place;
            if (meta.carrierBody === null) {
              return meta.staticCarrierFrame;
            }
            const cIdx = bodyIndexById.get(meta.carrierBody);
            if (cIdx === undefined) {
              missingCarrier = meta.carrierBody;
              return meta.staticCarrierFrame;
            }
            const cSample = worldAt(active!, cIdx, seconds, resolvedSide);
            if (cSample === undefined) {
              missingCarrier = meta.carrierBody;
              return meta.staticCarrierFrame;
            }
            const linkIdx = meta.carrierLinkIndex >= 0 ? meta.carrierLinkIndex : 0;
            const linkWorld = frameAt(cSample.frames, linkIdx);
            const carrierWorldTransform =
              meta.carrierPortLocal !== null
                ? AutoMovieGeometryTransform.compose(linkWorld, meta.carrierPortLocal)
                : linkWorld;
            const carrierWorld: IAutoMovieRigidTransform = toRigid(carrierWorldTransform);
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
            return { frame: carrierWorld, absolute: true };
          },
        ).get(body)!;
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
        // Only a chain with no moving ancestor has one frame for both sides
        // of every seek. Keep the composed frame private to this playback.
        if (support === undefined && ride.stationary === undefined) {
          ride.stationary = resolved;
          delete ride.chain;
        }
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

      const state = worldAt(active, bodyIdx!, seconds, resolvedSide);
      if (state === undefined) {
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
        for (const index of state.relations) {
          const { path } = active.motion.relations[index]!.statement;
          if (path.length !== 1) continue;
          const meta = attachmentMetadata.get(path[0]!);
          if (meta?.base === body) {
            support = meta.support;
            break;
          }
        }
      if (support === undefined) {
        // Placements are disjoint and ordered. At a handoff the left limit
        // belongs to the ending placement and the right to the starting one.
        const { placements } = active.motion.bodies[bodyIdx!]!;
        let low = 0;
        let high = placements.length;
        while (low < high) {
          const mid = low + Math.floor((high - low) / 2);
          const placement = placements[mid]!;
          const { start, end } = placement.interval;
          if (seconds < start || (seconds === start && resolvedSide === "left")) high = mid;
          else if (seconds > end || (seconds === end && resolvedSide === "right")) low = mid + 1;
          else {
            if (placement.type === "held") support = active.motion.bodies[placement.body]?.id;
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

function toRigid(frame: IAutoMovieTransform): IAutoMovieRigidTransform {
  return {
    position: frame.translation,
    rotation: frame.rotation,
  };
}
