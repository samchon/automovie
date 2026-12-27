import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { partedAt } from "../least-work/partedAt";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IRelationSide } from "./IRelationSide";
import { findBodyPieces } from "./findBodyPieces";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";
import { takeRelationSide } from "./takeRelationSide";

type Speed = Required<IAutoMovieStagingVelocity>;
type Sweep = AutoMovieKinematicsTreeSweep.ISweep;

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare the places of bodies at one second of an interval, each found once.
 *
 * A body that another one holds is placed after its holder. A root hangs only on a link, so one
 * that a frame of a rule holds has its curves in the world. At the end of the interval
 * the curves are read from the left.
 *
 * @param speeds Whether the velocities of all links are asked too.
 */
export function prepareBodyPlacing(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  second: number,
  speeds: boolean = false,
): IBodyPlacing {
  const side: AutoMovieCompilerSide = second < interval.end ? "right" : "left";
  const known: Map<number, IAutoMovieStagingResult<Sweep>> = new Map();

  function sweep(
    body: number,
    root: IAutoMovieRigidTransform,
    values: Float64Array,
    velocity: Speed | null,
    rates: Float64Array | null,
    own?: IAutoMovieResolvedPieces,
  ): IAutoMovieStagingResult<Sweep> {
    const { id, rig } = staging.bodies[body]!;
    const parted = partedAt(own, second, side);
    if (typeof parted === "string")
      return refuseMass(producer, "missing", null, `A place of each link of ${id} that came off`, `${parted} It has no place at ${second} s.`, `Give the curves of each link of ${id} that came off.`);
    const pose: IAutoMovieResolvedPose.IBody = {
      body,
      root,
      values,
      velocity,
      rates,
      ...(parted.length > 0 && { parted }),
    };
    return AutoMovieKinematicsTreeSweep.sweep({
      rig,
      pose,
      want: speeds ? { velocities: true } : {},
    });
  }

  function begun(body: number): IAutoMovieStagingResult<Sweep> {
    const { id, start } = staging.bodies[body]!;
    if (!start)
      return refuseMass(producer, "missing", null, `A begin of ${id}`, `${id} states no place at which it begins, and no movement of it is known.`, `Give the movement of ${id}, or state its \`start\`.`);
    const side: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
      staging,
      start.in,
    );
    if (!side.success) return side;
    const links: (Sweep | null)[] = staging.bodies.map(() => null);
    for (const one of side.value.bodies) {
      const from: IAutoMovieStagingResult<Sweep> = begun(one);
      if (!from.success) return from;
      links[one] = from.value;
    }
    const placed = AutoMovieKinematicsFrameReading.place({
      bodies: staging.bodies,
      relations: [],
      loose: [],
      frames: [start.in],
      links,
      bases: null,
      kept: [],
      tolerance: staging.staging.tolerance.distance,
    });
    if (!placed.success) return placed;
    return sweep(
      body,
      Rigid.prepareCompose(placed.value[0]!.at)(start.place),
      start.values,
      speeds ? { linear: ZERO, angular: ZERO } : null,
      speeds ? new Float64Array(start.values.length) : null,
    );
  }

  function moved(body: number): IAutoMovieStagingResult<Sweep> {
    const { id, rig, fixed } = staging.bodies[body]!;
    const own: IAutoMovieResolvedPieces | undefined = findBodyPieces(
      pieces,
      body,
      interval,
    );
    if (!own?.place || !own.attitude)
      return fixed && !own ? begun(body) : refuseMass(producer, "missing", null, `A movement of ${id}`, `No curves of the root of ${id} hold at ${second} s, so its place is not known.`, `Give the movement of ${id} over the phase.`);

    const values: Float64Array = own.still.slice();
    const rates: Float64Array | null = speeds
      ? new Float64Array(rig.coordinates.length)
      : null;
    own.coordinates.forEach(
      (curve: IAutoMovieStagedCurve | null, index: number): void => {
        if (curve)
          Cubic.readStagedCurve(curve, second, side, values, rates, index);
      },
    );
    const at: Float64Array = new Float64Array(7);
    const change: Float64Array | null = speeds ? new Float64Array(7) : null;
    Cubic.readStagedCurve(own.place, second, side, at, change, 0);
    Cubic.readStagedCurve(own.attitude, second, side, at, change, 3);
    const { position, rotation }: IAutoMovieRigidTransform = readLinkFrame(
      at,
      0,
    );
    const size: number = Math.sqrt(
      rotation.x * rotation.x + rotation.y * rotation.y + rotation.z * rotation.z + rotation.w * rotation.w,
    );
    const place: IAutoMovieRigidTransform = {
      position,
      rotation: {
        x: rotation.x / size,
        y: rotation.y / size,
        z: rotation.z / size,
        w: rotation.w / size,
      },
    };
    const speed: Speed | null = change && readSpeed(change, rotation, size);
    if (own.holder < 0) return sweep(body, place, values, speed, rates, own);

    let ruled: boolean = false;
    for (const frame of staging.statements[own.holder]!.frames.slice(0, 2)) {
      const held: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
        staging,
        frame,
      );
      if (!held.success) return held;
      ruled ||= held.value.slides;
      if (held.value.slides) continue;
      if (held.value.body === body) continue;
      if (held.value.body < 0)
        return sweep(body, place, values, speed, rates, own);
      const holder: IAutoMovieStagingResult<Sweep> = now(held.value.body);
      if (!holder.success) return holder;
      const link: IAutoMovieRigidTransform = readLinkFrame(
        holder.value.frames,
        held.value.link,
      );
      const root: IAutoMovieRigidTransform = Rigid.prepareCompose(link)(place);
      if (!speed) return sweep(body, root, values, null, null, own);
      const lead: Speed = readLinkSpeed(
        holder.value.velocities,
        held.value.link,
      );
      const direct: (local: Vector) => Vector = Rigid.prepareDirection(link);
      const arm: Vector = direct(place.position);
      return sweep(
        body,
        root,
        values,
        {
          linear: V.add(
            V.addScaled(
              lead.linear,
              V.cross(lead.angular, arm),
              1 / Rotation.RAD2DEG,
            ),
            direct(speed.linear),
          ),
          angular: V.add(lead.angular, direct(speed.angular)),
        },
        rates,
        own,
      );
    }
    if (ruled) return sweep(body, place, values, speed, rates, own);
    return refuseMass(
      producer,
      "conflict",
      own.holder,
      "A relation to another body",
      `Relation ${own.holder} joins ${id} to itself, so it cannot hold its root.`,
      "Name a relation to the body that carries it, or -1 for the world.",
    );
  }

  function now(body: number): IAutoMovieStagingResult<Sweep> {
    const before: IAutoMovieStagingResult<Sweep> | undefined = known.get(body);
    if (before) return before;
    const found: IAutoMovieStagingResult<Sweep> = moved(body);
    known.set(body, found);
    return found;
  }

  return { now, begun };
}

function readLinkSpeed(velocities: Float64Array | null, link: number): Speed {
  if (!velocities) return { linear: ZERO, angular: ZERO };
  const at: number = 6 * link;
  return {
    linear: {
      x: velocities[at]!,
      y: velocities[at + 1]!,
      z: velocities[at + 2]!,
    },
    angular: {
      x: velocities[at + 3]!,
      y: velocities[at + 4]!,
      z: velocities[at + 5]!,
    },
  };
}

/** Turning speed is twice the vector part of the quaternion rate times the inverse turn. */
function readSpeed(
  change: Float64Array,
  rotation: IAutoMovieRigidTransform["rotation"],
  size: number,
): Speed {
  const turn: Vector = { x: change[3]!, y: change[4]!, z: change[5]! };
  const twice: Vector = V.subtract(
    V.addScaled(V.scale(turn, rotation.w), rotation, -change[6]!),
    V.cross(turn, rotation),
  );
  return {
    linear: { x: change[0]!, y: change[1]!, z: change[2]! },
    angular: V.scale(twice, (2 * Rotation.RAD2DEG) / (size * size)),
  };
}
