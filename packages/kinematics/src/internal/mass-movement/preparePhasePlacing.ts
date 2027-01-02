import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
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
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { indexPiecesByBody } from "../least-work/indexPiecesByBody";
import { partedAt } from "../least-work/partedAt";
import { prepareScalarCurveGroupReader } from "../least-work/prepareScalarCurveGroupReader";
import { readCurveFrame } from "../least-work/readCurveFrame";
import { holdsAt } from "../staged-motion/holdsAt";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IRelationSide } from "./IRelationSide";
import { findBodyPieces } from "./findBodyPieces";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";
import { takeRelationSide } from "./takeRelationSide";

type Speed = Required<IAutoMovieStagingVelocity>;
type Sweep = AutoMovieKinematicsTreeSweep.ISweep;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Share sweeps at prepared knots on the same side of a phase.
 *
 * Other sweeps live only as long as the placement reading them.
 *
 * @param alwaysSpeeds Whether every sweep includes link velocities so outer placements and inner
 *   slip probes share a single sweep per distinct `(body, second, side)`.
 * @param single Select pieces by the middle of one whole interval for body placement.
 *   Phase queries select the piece at the requested side of the sample instead.
 */
export function preparePhasePlacing(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  alwaysSpeeds: boolean,
  linksByBody?: ReadonlyMap<number, Int32Array | null>,
  knots?: ReadonlySet<number>,
  single?: IAutoMovieMotionInterval,
  piecesByBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> = indexPiecesByBody(pieces),
): (
  interval: IAutoMovieMotionInterval,
  second: number,
  speeds?: boolean,
  side?: AutoMovieCompilerSide,
) => IBodyPlacing {
  let begunCache: Map<number, IBegunEntry> | undefined;
  // A placement may change inside a phase without changing its relations.
  // Keep their original order, as the played body's placement reader does.
  const sweepCache: Record<
    AutoMovieCompilerSide,
    ISideSweepCache
  > | undefined = knots
    ? {
        left: { bySecond: new Map(), negZero: undefined },
        right: { bySecond: new Map(), negZero: undefined },
      }
    : undefined;
  const activeCurvesByPieces: Map<IAutoMovieResolvedPieces, IActivePieceCurves> = new Map();
  const activeCoordsByBody: Map<number, IActiveBodyCoords> = new Map();
  const bodyScratch: Map<number, IBodyScratch> = new Map();
  let heldScratch: Map<number, IHeldScratch> | undefined;
  const frameValuesScratch: Float64Array = new Float64Array(7);
  const frameChangeScratch: Float64Array = new Float64Array(7);

  function getBodyScratch(body: number, width: number): IBodyScratch {
    let entry: IBodyScratch | undefined = bodyScratch.get(body);
    if (entry === undefined) {
      entry = { values: new Float64Array(width), rates: null };
      bodyScratch.set(body, entry);
    }
    return entry;
  }

  function getActiveCurves(
    body: number,
    own: IAutoMovieResolvedPieces,
    wantedLinks: Int32Array | null | undefined,
  ): IActivePieceCurves {
    const target: Int32Array | null = wantedLinks ?? null;
    const cached: IActivePieceCurves | undefined = activeCurvesByPieces.get(own);
    if (cached !== undefined && cached.wantedLinks === target) return cached;
    let mask: Uint8Array | null = null;
    if (target !== null) {
      let bodyEntry: IActiveBodyCoords | undefined = activeCoordsByBody.get(body);
      if (bodyEntry === undefined || bodyEntry.wantedLinks !== target) {
        const rig = staging.bodies[body]!.rig;
        const coordMask: Uint8Array = new Uint8Array(rig.coordinates.length);
        const visited: Uint8Array = new Uint8Array(rig.links.length);
        const chain: number[] | undefined = !alwaysSpeeds && target.length === 1 ? [] : undefined;
        for (let i: number = 0; i < target.length; ++i) {
          for (
            let at: number = target[i]!;
            at >= 0 && !visited[at];
            at = rig.links[at]!.parent
          ) {
            visited[at] = 1;
            chain?.push(at);
            const { first, count } = rig.links[at]!;
            if (first < 0) continue;
            for (let c: number = first; c < first + count; ++c) coordMask[c] = 1;
          }
        }
        bodyEntry = { wantedLinks: target, mask: coordMask, chain: chain?.reverse() };
        activeCoordsByBody.set(body, bodyEntry);
      }
      mask = bodyEntry.mask;
    }
    const coordinates = own.coordinates;
    const indices: number[] = [];
    const curves: IAutoMovieStagedCurve[] = [];
    for (let index: number = 0; index < coordinates.length; ++index) {
      const curve: IAutoMovieStagedCurve | null = coordinates[index]!;
      if (curve === null) continue;
      if (mask !== null && !mask[index]) continue;
      indices.push(index);
      curves.push(curve);
    }
    const entry: IActivePieceCurves = {
      wantedLinks: target,
      read: prepareScalarCurveGroupReader(indices, curves),
    };
    activeCurvesByPieces.set(own, entry);
    return entry;
  }

  function runSweep(
    body: number,
    second: number,
    side: AutoMovieCompilerSide,
    root: IAutoMovieRigidTransform,
    values: Float64Array,
    velocity: Speed | null,
    rates: Float64Array | null,
    withSpeeds: boolean,
    own?: IAutoMovieResolvedPieces,
    wantedLinks?: Int32Array | null,
  ): IAutoMovieStagingResult<Sweep> {
    const { id, rig } = staging.bodies[body]!;
    const parted = partedAt(own, second, side, withSpeeds);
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
      velocity,
      rates,
      ...(parted.length > 0 && { parted }),
    };
    const links: Int32Array | null | undefined =
      wantedLinks !== undefined ? wantedLinks : linksByBody?.get(body);
    if (!withSpeeds && own && parted.length === 0 && links?.length === 1) {
      // A selection or a parent may have changed since the coordinate mask
      // was built. Only reuse the order, never a frame from an earlier pose.
      const chain = activeCoordsByBody.get(body)?.chain;
      if (chain && chain[0] === 0 && chain.length < rig.links.length) {
        let at = links[0]!;
        let i = chain.length - 1;
        while (i >= 0 && at === chain[i] && at < rig.links.length) {
          const parent = rig.links[at]!.parent;
          if (parent >= at) break;
          at = parent;
          --i;
        }
        if (i < 0 && at < 0) {
          const { frames } = sweepFrames(rig, pose, null, false, false, chain);
          return { success: true, value: { frames, velocities: null, derivatives: null, mass: null } };
        }
      }
    }
    const want: AutoMovieKinematicsTreeSweep.IWant =
      links !== null && links !== undefined
        ? withSpeeds
          ? { links, velocities: true }
          : { links }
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
    begunCache ??= new Map();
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
    const links: (Sweep | null)[] = [];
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
      AutoMovieGeometryRigidTransform.prepareCompose(placed.value[0]!.at)(start.place),
      start.values,
      effectiveSpeeds ? { linear: ZERO, angular: ZERO } : null,
      effectiveSpeeds ? new Float64Array(start.values.length) : null,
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
    const isKnot: boolean = knots !== undefined && knots.has(second);
    const isNegZero: boolean = isKnot && Object.is(second, -0);
    const sideCache: ISideSweepCache | undefined = isKnot ? sweepCache![side] : undefined;
    let byBody: Map<number, ISweepEntry> | undefined =
      sideCache === undefined
        ? undefined
        : isNegZero
          ? sideCache.negZero
          : sideCache.bySecond.get(second);
    let local: Map<number, IAutoMovieStagingResult<Sweep>> | undefined;
    let firstBody: number = -1;
    let firstResult: IAutoMovieStagingResult<Sweep> | undefined;
    let lastBody: number = -1;
    let lastResult: IAutoMovieStagingResult<Sweep> | undefined;

    const begun = (body: number): IAutoMovieStagingResult<Sweep> =>
      begunWith(body, effectiveSpeeds, second, side);

    function piece(body: number): IAutoMovieResolvedPieces | undefined {
      if (single) return findBodyPieces(pieces, body, single, piecesByBody);
      return piecesByBody.get(body)?.find((one) => holdsAt(one.interval, second, side));
    }

    // A body and its holder fit in two slots. Record results as recursion
    // returns so the first completed sweep stays available to other bodies.
    function remember(
      body: number,
      result: IAutoMovieStagingResult<Sweep>,
    ): IAutoMovieStagingResult<Sweep> {
      if (lastResult !== undefined) {
        if (firstResult === undefined) {
          firstBody = lastBody;
          firstResult = lastResult;
        } else {
          if (local === undefined) {
            local = new Map();
            local.set(lastBody, lastResult);
          }
          local.set(body, result);
        }
      }
      lastBody = body;
      lastResult = result;
      return result;
    }

    function now(body: number): IAutoMovieStagingResult<Sweep> {
      if (body === lastBody && lastResult !== undefined) return lastResult;
      if (body === firstBody && firstResult !== undefined) return firstResult;
      const hit: IAutoMovieStagingResult<Sweep> | undefined = local?.get(body);
      if (hit !== undefined) {
        lastBody = body;
        lastResult = hit;
        return hit;
      }

      const own: IAutoMovieResolvedPieces | undefined = piece(body);
      const cached: ISweepEntry | undefined = byBody?.get(body);
      if (
        cached !== undefined &&
        cached.own === own &&
        (!speeds || cached.hasSpeeds)
      ) {
        if (
          cached.holderBody < 0 ||
          now(cached.holderBody) === cached.holderResult
        )
          return remember(body, cached.result);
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
        const wantedLinks: Int32Array | null | undefined = linksByBody?.get(body);
        const coordCount: number = rig.coordinates.length;
        let borrowed: IHeldScratch | undefined;
        // Keep the buffer private through holder recursion. The sweep returns
        // its own frames and retains no reference to the coordinates.
        try {
          let values: Float64Array;
          let rates: Float64Array | null;
          if (own.holder < 0) {
            const scratch: IBodyScratch = getBodyScratch(body, coordCount);
            values = scratch.values;
            values.set(own.still);
            if (effectiveSpeeds) {
              if (scratch.rates === null) scratch.rates = new Float64Array(coordCount);
              else scratch.rates.fill(0);
              rates = scratch.rates;
            } else {
              rates = null;
            }
          } else {
            const still = own.still;
            if (!effectiveSpeeds && still.length === coordCount) {
              heldScratch ??= new Map();
              let slot = heldScratch.get(body);
              if (!slot) {
                slot = { values: new Float64Array(coordCount), busy: false };
                heldScratch.set(body, slot);
              }
              if (!slot.busy && slot.values.length === coordCount) {
                borrowed = slot;
                slot.busy = true;
                slot.values.set(still);
              }
            }
            values = borrowed?.values ?? still.slice();
            rates = effectiveSpeeds ? new Float64Array(coordCount) : null;
          }
          getActiveCurves(body, own, wantedLinks).read(second, side, values, rates);
          let root: IAutoMovieRigidTransform;
          let velocity: Speed | null;
          if (own.holder < 0) {
            const fv: Float64Array = frameValuesScratch;
            const fc: Float64Array | null = effectiveSpeeds ? frameChangeScratch : null;
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(own.place, second, side, fv, fc, 0);
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(own.attitude, second, side, fv, fc, 3);
            const rx: number = fv[3]!;
            const ry: number = fv[4]!;
            const rz: number = fv[5]!;
            const rw: number = fv[6]!;
            const size: number = Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw);
            root = {
              position: { x: fv[0]!, y: fv[1]!, z: fv[2]! },
              rotation:
                size === 1
                  ? { x: rx, y: ry, z: rz, w: rw }
                  : { x: rx / size, y: ry / size, z: rz / size, w: rw / size },
            };
            if (fc !== null) {
              const tx: number = fc[3]!;
              const ty: number = fc[4]!;
              const tz: number = fc[5]!;
              const negW: number = -fc[6]!;
              const scale: number = (2 * AutoMovieGeometryRotationOperations.RAD2DEG) / (size * size);
              velocity = {
                linear: { x: fc[0]!, y: fc[1]!, z: fc[2]! },
                angular: {
                  x: (tx * rw + rx * negW - (ty * rz - tz * ry)) * scale,
                  y: (ty * rw + ry * negW - (tz * rx - tx * rz)) * scale,
                  z: (tz * rw + rz * negW - (tx * ry - ty * rx)) * scale,
                },
              };
            } else {
              velocity = null;
            }
          } else {
            const { at: place, raw, size, change } = readCurveFrame(
              own.place,
              own.attitude,
              second,
              side,
              effectiveSpeeds,
            );
            root = place;
            velocity = change && readSpeed(change, raw, size);
          }
          const place: IAutoMovieRigidTransform = root;
          const speed: Speed | null = velocity;
          let failure: IAutoMovieStagingResult<Sweep> | null = null;
          if (own.holder >= 0) {
            const frames = staging.statements[own.holder]!.frames;
            let placed = false;
            for (let index = 0; index < 2 && index < frames.length; ++index) {
              const held: IAutoMovieStagingResult<IRelationSide> =
                takeRelationSide(staging, frames[index]!);
              if (!held.success) {
                failure = held;
                break;
              }
              if (held.value.slides) {
                placed = true;
                continue;
              }
              if (held.value.body === body) continue;
              placed = true;
              if (held.value.body < 0) break;
              holderBody = held.value.body;
              holderResult = now(holderBody);
              if (!holderResult.success) {
                failure = holderResult;
                break;
              }
              const link = readLinkFrame(holderResult.value.frames, held.value.link);
              root = AutoMovieGeometryRigidTransform.prepareCompose(link)(place);
              if (speed)
                velocity = carriedSpeed(link, place.position, speed,
                  readLinkSpeed(holderResult.value.velocities, held.value.link));
              break;
            }
            if (!placed && !failure)
              failure = refuseMass(
                producer,
                "conflict",
                own.holder,
                "A relation to another body",
                `Relation ${own.holder} joins ${id} to itself, so it cannot hold its root.`,
                "Name a relation to the body that carries it, or -1 for the world.",
              );
          }
          result = failure ?? runSweep(
            body, second, side, root, values, velocity, rates, effectiveSpeeds, own, wantedLinks ?? null,
          );
        } finally {
          if (borrowed) borrowed.busy = false;
        }
      }

      if (sideCache !== undefined && byBody === undefined) {
        byBody = new Map();
        if (isNegZero) sideCache.negZero = byBody;
        else sideCache.bySecond.set(second, byBody);
      }
      byBody?.set(body, {
        own,
        holderBody,
        holderResult,
        hasSpeeds: effectiveSpeeds,
        result,
      });
      return remember(body, result);
    }

    return { now, begun, side, piece };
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

/** Turning speed is twice the vector part of the quaternion rate times the inverse turn. */
function readSpeed(
  change: Float64Array,
  rotation: IAutoMovieRigidTransform["rotation"],
  size: number,
): Speed {
  const turn: IAutoMovieVector3 = { x: change[3]!, y: change[4]!, z: change[5]! };
  const twice: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(turn, rotation.w), rotation, -change[6]!),
    AutoMovieGeometryVector3.cross(turn, rotation),
  );
  return {
    linear: { x: change[0]!, y: change[1]!, z: change[2]! },
    angular: AutoMovieGeometryVector3.scale(twice, (2 * AutoMovieGeometryRotationOperations.RAD2DEG) / (size * size)),
  };
}

function carriedSpeed(
  link: IAutoMovieRigidTransform,
  position: IAutoMovieVector3,
  speed: Speed,
  lead: Speed,
): Speed {
  const direct = AutoMovieGeometryRigidTransform.prepareDirection(link);
  const arm = direct(position);
  return {
    linear: AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.addScaled(lead.linear, AutoMovieGeometryVector3.cross(lead.angular, arm), 1 / AutoMovieGeometryRotationOperations.RAD2DEG),
      direct(speed.linear),
    ),
    angular: AutoMovieGeometryVector3.add(lead.angular, direct(speed.angular)),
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

interface ISideSweepCache {
  readonly bySecond: Map<number, Map<number, ISweepEntry>>;
  negZero: Map<number, ISweepEntry> | undefined;
}

interface IActiveBodyCoords {
  readonly wantedLinks: Int32Array;
  readonly mask: Uint8Array;
  readonly chain: readonly number[] | undefined;
}

interface IActivePieceCurves {
  readonly wantedLinks: Int32Array | null;
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
    values: Float64Array,
    rates: Float64Array | null,
  ) => void;
}

interface IHeldScratch {
  readonly values: Float64Array;
  busy: boolean;
}

interface IBodyScratch {
  readonly values: Float64Array;
  rates: Float64Array | null;
}
