import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { MaterialProjection } from "./MaterialProjection";
import { projectionFailure } from "./projectionFailure";
import { readTether } from "./readTether";
import type { IRetainedProps } from "./retainedProps";
import { sampledMaterial } from "./sampledMaterial";

export function prepareProjections(
  data: Pick<Reader, "contacts" | "custody" | "interactions">,
  prepared: IRetainedProps | undefined,
  read: Reader["read"],
  admitted: (instant: Reader.IInstant) => boolean,
  selected?: ReadonlySet<string>,
  source?: Services,
  join?: number,
  terminal?: number,
): Services & { [sampledMaterial]: MaterialProjection } {
  terminal = prepared?.terminal ?? terminal;
  const props = prepared?.declarations ?? [];
  function previous(instant: Reader.IInstant): Services | undefined {
    return join === undefined || instant.filmSecond < join || (instant.filmSecond === join && instant.side === "left")
      ? source
      : undefined;
  }
  const declarations = new Map(props.map((prop) => [prop.id, prop]));
  // A stationary prop (rigid or driven) has no actor dependency. Keep every
  // carrier, handoff and flight on the full material path.
  const stationary = new Set<string>();
  for (const item of props) {
    if ((item.fixed || prepared?.drives?.has(item.id)) &&
        !item.held && !item.mate && !item.mounted && !item.worn && !item.tracks?.length &&
        !prepared?.releases?.has(item.id)) stationary.add(item.id);
  }
  for (let i = 0; i < data.custody.length; ++i)
    stationary.delete(data.custody[i]!.prop);
  function frameOf(
    sample: Reader.ISample,
    instant: Reader.IInstant,
    id: string,
    seen = new Set<string>(),
  ): Frame | null {
    if (seen.has(id)) return null;
    seen.add(id);
    const performers = sample.performers;
    for (let i = 0; i < performers.length; ++i) {
      if (performers[i]!.id === id) return cloneFrame(performers[i]!.root);
    }
    const prop = declarations.get(id);
    if (!prop) return null;
    const flights = sample.flights;
    for (let i = 0; i < flights.length; ++i) {
      const flight = flights[i]!;
      if (flight.prop === id) {
        const p = flight.state.position;
        const r = flight.state.rotation ?? prop.frame.rotation;
        return {
          position: { x: p.x, y: p.y, z: p.z },
          rotation: { x: r.x, y: r.y, z: r.z, w: r.w },
        };
      }
    }
    const limit = instant.side === undefined && terminal !== undefined && instant.filmSecond === terminal
      ? { filmSecond: terminal, side: "left" as const }
      : instant;
    let custody: Reader.ICustody | undefined;
    for (let i = 0; i < data.custody.length; ++i) {
      const row = data.custody[i]!;
      if (row.prop === id && (active(row.interval.start, row.interval.end, limit) ||
          (instant.side === undefined && terminal === 0 && instant.filmSecond === 0 &&
            row.interval.start === 0 && row.interval.end === 0))) {
        custody = row;
        break;
      }
    }
    if (custody) {
      const carrier = siteFrame(
        sample,
        instant,
        custody.carrier,
        custody.site,
        seen,
      );
      return carrier ? composeFrames(carrier, custody.frame) : null;
    }
    const placed = prepared?.placed?.(id, limit);
    if (placed) return placed;
    if (prop.worn) {
      const { subject, bone, offset } = prop.worn;
      const anchor = siteFrame(sample, instant, subject, bone, seen);
      return anchor ? composeFrames(anchor, offset) : null;
    }
    if (prop.mounted) {
      const { prop: owner, point, offset } = prop.mounted;
      const anchor = siteFrame(sample, instant, owner, point, seen);
      return anchor ? composeFrames(anchor, offset) : null;
    }
    if (prop.mate?.type === "socket") {
      const { carrier, mouth } = prop.mate;
      const anchor = siteFrame(sample, instant, carrier, mouth, seen);
      if (!anchor) return null;
      return {
        position: anchor.position,
        rotation: Q.multiply(anchor.rotation, { x: 1, y: 0, z: 0, w: 0 }),
      };
    }
    if (prop.held || prop.mate) return null;
    return cloneFrame(prop.frame);
  }
  function siteFrame(sample: Reader.ISample, instant: Reader.IInstant, id: string, name: string,
    seen = new Set<string>()): Frame | null {
    let actor: Reader.ISubject | undefined;
    for (let i = 0; i < sample.performers.length; ++i) {
      if (sample.performers[i]!.id === id) {
        actor = sample.performers[i]!;
        break;
      }
    }
    if (actor) {
      const frames = actor.frames;
      for (let i = 0; i < frames.length; ++i) {
        const row = frames[i]!;
        if (
          (row.type === "site" ||
          row.type === "joint") &&
          row.path.length === 1 &&
          row.path[0] === name
        ) {
          const p = row.world.translation, r = row.world.rotation;
          return {
            position: { x: p.x, y: p.y, z: p.z },
            rotation: { x: r.x, y: r.y, z: r.z, w: r.w },
          };
        }
      }
    }
    const carrier = prepared?.carrier?.(id, name, instant, actor);
    if (carrier) return carrier;
    if (prepared?.drives?.has(id)) {
      const root = frameOf(sample, instant, id, seen);
      return root && (prepared.drives.at(id, name, instant, root) ?? null);
    }
    const local = prepared?.sites.get(id)?.get(name);
    if (!local) return null;
    const frame = frameOf(sample, instant, id, seen);
    return frame ? composeFrames(frame, local) : null;
  }
  function site(
    sample: Reader.ISample,
    instant: Reader.IInstant,
    id: string,
    name: string,
  ) {
    const prop = declarations.get(id);
    if (prop && Object.hasOwn(prop.points, name)) {
      const point = prop.points[name]!;
      const frame = frameOf(sample, instant, id);
      return frame
        ? direction(
            Rigid.preparePoint(frame)(point.point),
            Q.rotateVector(frame.rotation, point.normal),
          )
        : null;
    }
    const socket = siteFrame(sample, instant, id, name);
    return socket
      ? direction(
          socket.position,
          Q.rotateVector(socket.rotation, { x: 0, y: 1, z: 0 }),
        )
      : null;
  }
  const prop: Reader["prop"] = (id, instant, name) => {
    if (!admitted(instant))
      return refuse(id, "prop", "instant", String(instant.filmSecond));
    const original = previous(instant);
    if (original) return original.prop(id, instant, name);
    if (stationary.has(id)) {
      const limit = instant.side === undefined && terminal !== undefined && instant.filmSecond === terminal
        ? { filmSecond: terminal, side: "left" as const }
        : instant;
      const root = prepared?.placed?.(id, limit) ?? declarations.get(id)!.frame;
      if (prepared?.drives?.has(id)) {
        const frame = prepared.drives.at(id, name, instant, root);
        if (frame) return { success: true, value: frame };
      } else if (name === undefined) {
        return { success: true, value: cloneFrame(root) };
      } else {
        const local = prepared?.sites.get(id)?.get(name);
        if (local) return { success: true, value: composeFrames(root, local) };
      }
      return name === undefined
        ? refuse(id, "prop", "placement", id)
        : refuse(id, "prop", "site", name, [
            ...(prepared?.sites.get(id)?.keys() ?? []),
          ]);
    }
    const sample = read(instant);
    if (!sample.success) return projectionFailure(sample, id, "prop", instant);
    if (!declarations.has(id))
      return refuse(id, "prop", "prop", id, [...declarations.keys()]);
    const frame = name === undefined
      ? frameOf(sample.value, instant, id)
      : siteFrame(sample.value, instant, id, name);
    if (frame) return { success: true, value: frame };
    return name === undefined
      ? refuse(id, "prop", "placement", id)
      : refuse(id, "prop", "site", name, [
          ...(prepared?.sites.get(id)?.keys() ?? []),
        ]);
  };
  return {
    [sampledMaterial](sample, instant, id, name) {
      if (!declarations.has(id)) return null;
      if (name === undefined) return frameOf(sample, instant, id);
      return siteFrame(sample, instant, id, name) ?? site(sample, instant, id, name);
    },
    prop,
    propPose(id, instant) {
      if (!admitted(instant))
        return refuse(id, "propPose", "instant", String(instant.filmSecond));
      const retained = previous(instant);
      if (retained) return retained.propPose(id, instant);
      const frame = prop(id, instant);
      if (!frame.success) return frame;
      if (declarations.get(id)?.tracks?.length)
        return refuse(id, "propPose", "articulation", id);
      if (prepared?.drives?.has(id)) {
        const pose = prepared.drives.pose(id, instant, frame.value);
        return pose ? { success: true, value: pose } : refuse(id, "propPose", "articulation", id);
      }
      return { success: true, value: { root: frame.value, links: {}, travels: {} } };
    },
    tether(prop, id, instant) {
      if (!admitted(instant))
        return refuse(prop, "tether", "instant", String(instant.filmSecond));
      const retained = previous(instant);
      if (retained) return retained.tether(prop, id, instant);
      const sample = read(instant);
      if (!sample.success)
        return projectionFailure(sample, prop, "tether", instant);
      const line = declarations.get(prop)?.tethers?.find((item) => item.id === id);
      if (!line) return refuse(prop, "tether", "tether", id);
      const from = site(sample.value, instant, prop, line.from);
      const to = site(sample.value, instant, line.to.prop, line.to.point);
      if (!from || !to)
        return refuse(prop, "tether", "point", !from ? line.from : line.to.point);
      let length = line.length.metres;
      if (line.length.kind === "driven") {
        const end = line.length.articulation;
        const travel = sample.value.performers.find((item) => item.id === end.prop)?.travel
          .find((item) => item.joint === end.point || item.channel === end.point);
        if (!travel) return refuse(prop, "tether", "articulation", end.point);
        length = Math.max(0, length - line.length.per * travel.value);
      }
      const span = readTether(from.point, to.point, length);
      return span ? { success: true, value: span } : refuse(prop, "tether", "length", String(length));
    },
    bearing(performer, instant) {
      if (!admitted(instant))
        return refuse(performer, "bearing", "instant", String(instant.filmSecond));
      if (selected && !selected.has(performer))
        return refuse(performer, "bearing", "performer", performer);
      const retained = previous(instant);
      if (retained) return retained.bearing(performer, instant);
      const sample = read(instant);
      if (!sample.success)
        return projectionFailure(sample, performer, "bearing", instant);
      if (!sample.value.performers.some((row) => row.id === performer))
        return refuse(performer, "bearing", "performer", performer);
      const limit = instant.side === undefined && terminal === instant.filmSecond
        ? { filmSecond: terminal, side: "left" as const } : instant;
      const load: Reader.IContact[] = [];
      for (let i = 0; i < data.contacts.length; ++i) {
        const row = data.contacts[i]!;
        if (
          row.performer === performer && row.kind !== "strike" && active(row.start, row.end, limit)
        )
          load.push(row);
      }
      function arm(side: "left" | "right"): boolean {
        return load.some(({ part }) => part === side + "Hand" || part === side + "UpperArm" ||
          part === side + "LowerArm") || props.some(({ held, id }) => held?.subject === performer &&
            held.side === side && !data.custody.some((row) => row.prop === id &&
              row.interval.start <= instant.filmSecond && !active(row.interval.start, row.interval.end, limit)));
      }
      return { success: true, value: { leftArm: arm("left"), rightArm: arm("right"),
        trunk: load.some(({ part }) => part === "chest" || part === "back" || part === "seat") } };
    },
    aim(performer, target, instant) {
      if (!admitted(instant))
        return refuse(performer, "aim", "instant", String(instant.filmSecond));
      if (selected && !selected.has(performer))
        return refuse(performer, "aim", "performer", performer);
      const retained = previous(instant);
      if (retained) {
        const result = retained.aim(performer, target, instant);
        if (result.success || join !== undefined) return result;
      }
      const sample = read(instant);
      if (!sample.success)
        return projectionFailure(sample, performer, "aim", instant);
      const actor = sample.value.performers.find((row) => row.id === performer);
      if (!actor) return refuse(performer, "aim", "performer", performer);
      if (target.kind === "prop") {
        const value = site(sample.value, instant, target.subject, target.point);
        return value ? { success: true, value } : refuse(performer, "aim", "point", target.point);
      }
      if (
        target.kind === "self" || (target.kind === "person" && !target.tangent)
      ) {
        const owner = target.kind === "self" ? performer : target.subject;
        const value = site(sample.value, instant, owner, target.region);
        return value ? { success: true, value } : refuse(performer, "aim", "region", target.region);
      }
      if (target.kind !== "point" || target.frame === "stature")
        return refuse(performer, "aim", "measurement", target.kind);
      const local = target.frame === "performer";
      const point = local ? Rigid.preparePoint(actor.root)(target.at) : target.at;
      const normal = !target.normal ? V.subtract(actor.root.position, point)
        : local ? Q.rotateVector(actor.root.rotation, target.normal) : target.normal;
      const value = direction(point, normal);
      return value ? { success: true, value } : refuse(performer, "aim", "normal", target.kind);
    },
    fracture(request, instant) {
      if (!admitted(instant)) return motionFailure("motion.fracture", "range", request.subject,
        "a covered instant", "This impact lies outside playback.");
      const retained = previous(instant);
      if (retained) return retained.fracture(request, instant);
      const hit = data.interactions.find((row) => row.id === request.hit &&
        row.target === request.subject && row.kind === "hit");
      if (!hit || instant.filmSecond < hit.filmSecond ||
          (instant.side === "left" && instant.filmSecond === hit.filmSecond)) return { success: true, value: null };
      if (prepared?.fracture) return prepared.fracture(request, hit, instant);
      return motionFailure("motion.fracture", "service", request.subject,
        "a retained breakable model", "The struck subject lacks a retained fracture projection.");
    },
  };
}

type Services = Pick<Reader, "propPose" | "prop" | "tether" | "aim" | "bearing" | "fracture">;

function refuse(
  performer: string, act: string, axis: string, value: string,
  alternatives?: string[],
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieMotionError>> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "motion",
        kind: "participant",
        severity: "error",
        performer,
        act,
        instance: 1,
        path: "",
        segments: [axis],
        sources: [],
        iterations: [],
        axis,
        value,
        feasible: alternatives
          ? { kind: "alternatives", values: alternatives }
          : null,
        expected: "a retained " + axis,
        reason: "The request cannot be resolved at this instant.",
        fix: "Select a covered instant and a declared " + axis + ".",
      },
    ],
  };
}

function active(start: number, end: number, instant: Reader.IInstant): boolean {
  return instant.side === "left"
    ? start < instant.filmSecond && instant.filmSecond <= end
    : start <= instant.filmSecond && instant.filmSecond < end;
}

function cloneFrame(f: Frame): Frame {
  const p = f.position, r = f.rotation;
  return {
    position: { x: p.x, y: p.y, z: p.z },
    rotation: { x: r.x, y: r.y, z: r.z, w: r.w },
  };
}

function composeFrames(parent: Frame, local: Frame): Frame {
  return {
    position: V.add(
      parent.position,
      Q.rotateVector(parent.rotation, local.position),
    ),
    rotation: Q.normalize(Q.multiply(parent.rotation, local.rotation)),
  };
}

function direction(point: Vector, normal: Vector) {
  const size = V.length(normal);
  // Reject degenerate or overflowed normal magnitude.
  if (size <= 0 || size === Infinity) return null;
  return { point: { ...point }, normal: V.normalize(normal) };
}
