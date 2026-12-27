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
import { holdsAt } from "../staged-motion/holdsAt";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IRelationSide } from "./IRelationSide";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";
import { takeRelationSide } from "./takeRelationSide";

type Speed = Required<IAutoMovieStagingVelocity>;
type Sweep = AutoMovieKinematicsTreeSweep.ISweep;

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Share sweeps at prepared knots on the same side of a phase.
 *
 * Other sweeps live only as long as the placement reading them.
 *
 * @param alwaysSpeeds Whether every sweep includes link velocities so outer placements and inner
 *   slip probes share a single sweep per distinct `(body, second, side)`.
 */
export function preparePhasePlacing(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  alwaysSpeeds: boolean,
  linksByBody?: ReadonlyMap<number, Int32Array | null>,
  knots: ReadonlySet<number> = new Set(),
): (
  interval: IAutoMovieMotionInterval,
  second: number,
  speeds?: boolean,
  side?: AutoMovieCompilerSide,
) => IBodyPlacing {
  const begunCache: Map<number, IBegunEntry> = new Map();
  // A placement may change inside a phase without changing its relations.
  // Keep their original order, as the played body's placement reader does.
  const placements: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (const one of pieces) {
    const own = placements.get(one.body);
    if (own) own.push(one);
    else placements.set(one.body, [one]);
  }
  const sweepCache: Record<
    AutoMovieCompilerSide,
    Map<string, Map<number, ISweepEntry>>
  > = {
    left: new Map(),
    right: new Map(),
  };

  function runSweep(
    body: number,
    second: number,
    side: AutoMovieCompilerSide,
    root: IAutoMovieRigidTransform,
    values: Float64Array,
    velocity: Speed,
    rates: Float64Array,
    withSpeeds: boolean,
    own?: IAutoMovieResolvedPieces,
  ): IAutoMovieStagingResult<Sweep> {
    const { id, rig } = staging.bodies[body]!;
    const parted = partedAt(own, second, side);
    if (typeof parted === "string")
      return refuseMass(
        producer,
        "missing",
        null,
        `A place of each link of ${id} that came off`,
        `${parted} It has no place at ${second} s.`,
        `Give the curves of each link of ${id} that came off.`,
      );
    const pose: IAutoMovieResolvedPose.IBody = {
      body,
      root,
      values,
      velocity: withSpeeds ? velocity : null,
      rates: withSpeeds ? rates : null,
      ...(parted.length > 0 && { parted }),
    };
    const wantedLinks: Int32Array | null | undefined = linksByBody?.get(body);
    const want: AutoMovieKinematicsTreeSweep.IWant =
      wantedLinks !== null && wantedLinks !== undefined
        ? withSpeeds
          ? { links: wantedLinks, velocities: true }
          : { links: wantedLinks }
        : withSpeeds
          ? { velocities: true }
          : {};
    return AutoMovieKinematicsTreeSweep.sweep({
      rig,
      pose,
      want,
    });
  }

  function begunWith(
    body: number,
    withSpeeds: boolean,
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<Sweep> {
    const cached: IBegunEntry | undefined = begunCache.get(body);
    if (cached !== undefined && (!withSpeeds || cached.hasSpeeds))
      return cached.result;
    const effectiveSpeeds: boolean = withSpeeds || alwaysSpeeds;
    const { id, start } = staging.bodies[body]!;
    if (!start) {
      const missing: IAutoMovieStagingResult<Sweep> = refuseMass(
        producer,
        "missing",
        null,
        `A begin of ${id}`,
        `${id} states no place at which it begins, and no movement of it is known.`,
        `Give the movement of ${id}, or state its \`start\`.`,
      );
      begunCache.set(body, { hasSpeeds: effectiveSpeeds, result: missing });
      return missing;
    }
    const relationSide: IAutoMovieStagingResult<IRelationSide> =
      takeRelationSide(staging, start.in);
    if (!relationSide.success) {
      begunCache.set(body, {
        hasSpeeds: effectiveSpeeds,
        result: relationSide,
      });
      return relationSide;
    }
    const links: (Sweep | null)[] = staging.bodies.map(() => null);
    for (const one of relationSide.value.bodies) {
      const from: IAutoMovieStagingResult<Sweep> = begunWith(
        one,
        effectiveSpeeds,
        second,
        side,
      );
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
    const result: IAutoMovieStagingResult<Sweep> = runSweep(
      body,
      second,
      side,
      Rigid.prepareCompose(placed.value[0]!.at)(start.place),
      start.values,
      { linear: ZERO, angular: ZERO },
      new Float64Array(start.values.length),
      effectiveSpeeds,
    );
    begunCache.set(body, { hasSpeeds: effectiveSpeeds, result });
    return result;
  }

  return (
    interval: IAutoMovieMotionInterval,
    second: number,
    speeds: boolean = false,
    side: AutoMovieCompilerSide = second < interval.end || interval.start === interval.end ? "right" : "left",
  ): IBodyPlacing => {
    const effectiveSpeeds: boolean = speeds || alwaysSpeeds;
    const key: string | null = knots.has(second)
      ? Object.is(second, -0)
        ? "-0"
        : String(second)
      : null;
    let byBody: Map<number, ISweepEntry> | undefined =
      key === null ? undefined : sweepCache[side].get(key);
    const local: Map<number, IAutoMovieStagingResult<Sweep>> = new Map();

    const begun = (body: number): IAutoMovieStagingResult<Sweep> =>
      begunWith(body, effectiveSpeeds, second, side);

    function now(body: number): IAutoMovieStagingResult<Sweep> {
      const hit: IAutoMovieStagingResult<Sweep> | undefined = local.get(body);
      if (hit !== undefined) return hit;

      const own: IAutoMovieResolvedPieces | undefined = placements.get(body)?.find(
        (one) => holdsAt(one.interval, second, side),
      );
      const cached: ISweepEntry | undefined = byBody?.get(body);
      if (
        cached !== undefined &&
        cached.own === own &&
        (!speeds || cached.hasSpeeds)
      ) {
        if (
          cached.holderBody < 0 ||
          now(cached.holderBody) === cached.holderResult
        ) {
          local.set(body, cached.result);
          return cached.result;
        }
      }

      const { id, rig, fixed } = staging.bodies[body]!;
      let holderBody: number = -1;
      let holderResult: IAutoMovieStagingResult<Sweep> | null = null;
      let result: IAutoMovieStagingResult<Sweep>;

      if (!own?.place || !own.attitude) {
        result =
          fixed && !own
            ? begun(body)
            : refuseMass(
                producer,
                "missing",
                null,
                `A movement of ${id}`,
                `No curves of the root of ${id} hold at ${second} s, so its place is not known.`,
                `Give the movement of ${id} over the phase.`,
              );
      } else {
        const values: Float64Array = own.still.slice();
        const rates: Float64Array = new Float64Array(rig.coordinates.length);
        own.coordinates.forEach(
          (curve: IAutoMovieStagedCurve | null, index: number): void => {
            if (curve)
              Cubic.readStagedCurve(curve, second, side, values, rates, index);
          },
        );
        const at: Float64Array = new Float64Array(7);
        const change: Float64Array = new Float64Array(7);
        Cubic.readStagedCurve(own.place, second, side, at, change, 0);
        Cubic.readStagedCurve(own.attitude, second, side, at, change, 3);
        const { position, rotation }: IAutoMovieRigidTransform = readLinkFrame(
          at,
          0,
        );
        const size: number = Math.sqrt(
          rotation.x * rotation.x +
            rotation.y * rotation.y +
            rotation.z * rotation.z +
            rotation.w * rotation.w,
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
        const turn: Vector = { x: change[3]!, y: change[4]!, z: change[5]! };
        const twice: Vector = V.subtract(
          V.addScaled(V.scale(turn, rotation.w), rotation, -change[6]!),
          V.cross(turn, rotation),
        );
        const speed: Speed = {
          linear: { x: change[0]!, y: change[1]!, z: change[2]! },
          angular: V.scale(twice, (2 * Rotation.RAD2DEG) / (size * size)),
        };

        if (own.holder < 0) {
          result = runSweep(
            body,
            second,
            side,
            place,
            values,
            speed,
            rates,
            effectiveSpeeds,
            own,
          );
        } else {
          let ruled: boolean = false;
          let resolved: IAutoMovieStagingResult<Sweep> | null = null;
          for (const frame of staging.statements[own.holder]!.frames.slice(
            0,
            2,
          )) {
            const held: IAutoMovieStagingResult<IRelationSide> =
              takeRelationSide(staging, frame);
            if (!held.success) {
              resolved = held;
              break;
            }
            ruled ||= held.value.slides;
            if (held.value.slides) continue;
            if (held.value.body === body) continue;
            if (held.value.body < 0) {
              resolved = runSweep(
                body,
                second,
                side,
                place,
                values,
                speed,
                rates,
                effectiveSpeeds,
                own,
              );
              break;
            }
            holderBody = held.value.body;
            holderResult = now(holderBody);
            if (!holderResult.success) {
              resolved = holderResult;
              break;
            }
            const link: IAutoMovieRigidTransform = readLinkFrame(
              holderResult.value.frames,
              held.value.link,
            );
            const lead: Speed = readLinkSpeed(
              holderResult.value.velocities,
              held.value.link,
            );
            const direct: (local: Vector) => Vector =
              Rigid.prepareDirection(link);
            const arm: Vector = direct(place.position);
            resolved = runSweep(
              body,
              second,
              side,
              Rigid.prepareCompose(link)(place),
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
              effectiveSpeeds,
              own,
            );
            break;
          }
          if (resolved !== null) result = resolved;
          else if (ruled)
            result = runSweep(
              body,
              second,
              side,
              place,
              values,
              speed,
              rates,
              effectiveSpeeds,
              own,
            );
          else
            result = refuseMass(
              producer,
              "conflict",
              own.holder,
              "A relation to another body",
              `Relation ${own.holder} joins ${id} to itself, so it cannot hold its root.`,
              "Name a relation to the body that carries it, or -1 for the world.",
            );
        }
      }

      if (key !== null && byBody === undefined) {
        byBody = new Map();
        sweepCache[side].set(key, byBody);
      }
      byBody?.set(body, {
        own,
        holderBody,
        holderResult,
        hasSpeeds: effectiveSpeeds,
        result,
      });
      local.set(body, result);
      return result;
    }

    return { now, begun };
  };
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

interface IBegunEntry {
  readonly hasSpeeds: boolean;
  readonly result: IAutoMovieStagingResult<Sweep>;
}

interface ISweepEntry {
  readonly own: IAutoMovieResolvedPieces | undefined;
  readonly holderBody: number;
  readonly holderResult: IAutoMovieStagingResult<Sweep> | null;
  readonly hasSpeeds: boolean;
  readonly result: IAutoMovieStagingResult<Sweep>;
}
