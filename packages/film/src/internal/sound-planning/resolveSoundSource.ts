import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieRigidTransform,
  IAutoMovieSoundPlace,
  IAutoMovieSoundSource,
  IAutoMovieVector3,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";

/** Spatial chord tolerance in metres for simplifying continuous motion keys. */
const KEY_POSITION_TOLERANCE: number = 0.01;
/** Angular direction tolerance (radians) for simplifying continuous motion keys. */
const KEY_ANGLE_TOLERANCE: number = 0.01;

interface ISampledPoint {
  readonly frame: number;
  readonly position: IAutoMovieVector3;
  readonly room: string | undefined;
  readonly cut: boolean;
}

function directionDeviation(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const lenA: number = AutoMovieGeometryMath.hypot(a.x, a.y, a.z);
  const lenB: number = AutoMovieGeometryMath.hypot(b.x, b.y, b.z);
  if (lenA <= 1e-9 || lenB <= 1e-9) {
    return AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  const dot: number = Math.max(
    -1,
    Math.min(1, (a.x * b.x + a.y * b.y + a.z * b.z) / (lenA * lenB)),
  );
  return AutoMovieGeometryMath.acos(dot);
}

function positionDeviation(
  actual: IAutoMovieVector3,
  interp: IAutoMovieVector3,
): number {
  return AutoMovieGeometryMath.hypot(
    actual.x - interp.x,
    actual.y - interp.y,
    actual.z - interp.z,
  );
}

/**
 * Derive an `IAutoMovieSoundPlace`, optional room id, and contiguous room spans
 * for a dialogue line, sound cue, or room-tone bed from its
 * `IAutoMovieSoundSource` (#8847).
 *
 * Explicit `place` keys ALWAYS override `source` with zero source sampling work.
 * For `body`, `site`, and `region` sources, samples listener-relative world
 * positions across `[startFrame, endFrame)` with adaptive interior motion
 * subdivision to explicit spatial/angular error tolerance, emits `key.cut: true`
 * at edit cuts so `preparePlacedGains` holds cleanly across cut boundaries,
 * evaluates room containment on the SELECTED world position after actor choice,
 * and records room transitions across contiguous spans.
 */
export function resolveSoundSource(
  props: resolveSoundSource.IProps,
): resolveSoundSource.IResolved {
  const {
    path,
    startFrame,
    endFrame,
    explicitPlace,
    explicitRoom,
    source,
    sampleFrames,
    sampler,
  } = props;

  // Explicit `place` ALWAYS overrides `source` with zero sampling work.
  if (explicitPlace !== undefined) {
    return {
      place: explicitPlace,
      room: explicitRoom,
      roomSpans:
        explicitRoom === undefined
          ? []
          : [{ startFrame, endFrame, room: explicitRoom }],
      warnings: [],
    };
  }
  if (source === undefined) {
    return {
      place: undefined,
      room: explicitRoom,
      roomSpans:
        explicitRoom === undefined
          ? []
          : [{ startFrame, endFrame, room: explicitRoom }],
      warnings: [],
    };
  }

  const warnings: IAutoMovieConstraintError[] = [];
  const hasRef: boolean = source.referenceMeters !== undefined;
  const refValid: boolean =
    hasRef &&
    source.referenceMeters! > 0 &&
    source.referenceMeters! < Infinity;
  if (hasRef && !refValid) {
    warnings.push({
      ...productionSoundFinding(
        "range",
        `${path}.source.referenceMeters`,
        source.referenceMeters,
        "A positive finite reference distance in metres.",
        `Sound source referenceMeters (${source.referenceMeters}) must be positive and finite.`,
        "Supply a positive finite referenceMeters or omit it.",
      ),
      severity: "warning",
    });
  }
  const hasSpread: boolean = source.spreadMeters !== undefined;
  const spreadValid: boolean =
    hasSpread &&
    source.spreadMeters! >= 0 &&
    source.spreadMeters! < Infinity;
  if (hasSpread && !spreadValid) {
    warnings.push({
      ...productionSoundFinding(
        "range",
        `${path}.source.spreadMeters`,
        source.spreadMeters,
        "A nonnegative finite spread in metres.",
        `Sound source spreadMeters (${source.spreadMeters}) must be nonnegative and finite.`,
        "Supply a nonnegative finite spreadMeters or omit it.",
      ),
      severity: "warning",
    });
  }

  let ambiguityWarned: boolean = false;
  const sampleCache: Map<number, ISampledPoint | null> = new Map();
  const cutSet: Set<number> = new Set();
  for (const cut of sampler.cutFrames?.(startFrame, endFrame) ?? []) {
    if (cut > startFrame && cut < endFrame) cutSet.add(cut);
  }

  function sampleAt(frame: number, isCut: boolean): ISampledPoint | null {
    const cached = sampleCache.get(frame);
    if (cached !== undefined) {
      return cached === null ? null : isCut && !cached.cut ? { ...cached, cut: true } : cached;
    }
    const listener: IAutoMovieRigidTransform | null =
      sampler.listenerAt(frame);
    if (listener === null) {
      sampleCache.set(frame, null);
      return null;
    }

    let worldPosition: IAutoMovieVector3 | null = null;
    let sampledRoom: string | undefined = explicitRoom;

    if (source!.type === "body") {
      const sampled = sampler.bodyAt(source!.path, frame, source!.actor);
      if (sampled !== null) {
        if (sampled.candidates.length === 1) {
          const chosen = sampled.candidates[0]!;
          worldPosition = chosen.position;
          if (sampledRoom === undefined) {
            sampledRoom =
              chosen.room ??
              sampler.roomAt?.(worldPosition, frame) ??
              sampled.room;
          }
        } else if (sampled.candidates.length > 1) {
          if (source!.actor === "middle") {
            let sx: number = 0;
            let sy: number = 0;
            let sz: number = 0;
            for (const c of sampled.candidates) {
              sx += c.position.x;
              sy += c.position.y;
              sz += c.position.z;
            }
            const inv: number = 1 / sampled.candidates.length;
            worldPosition = { x: sx * inv, y: sy * inv, z: sz * inv };
            if (sampledRoom === undefined) {
              sampledRoom =
                sampler.roomAt?.(worldPosition, frame) ?? sampled.room;
            }
          } else if (source!.actor !== undefined) {
            const matched = sampled.candidates.find(
              (c): boolean => c.id === source!.actor,
            );
            const chosen = matched ?? sampled.candidates[0]!;
            worldPosition = chosen.position;
            if (sampledRoom === undefined) {
              sampledRoom =
                chosen.room ??
                sampler.roomAt?.(worldPosition, frame) ??
                sampled.room;
            }
          } else {
            if (!ambiguityWarned) {
              ambiguityWarned = true;
              warnings.push({
                ...productionSoundFinding(
                  "coverage",
                  `${path}.source.actor`,
                  source!.path.join("/"),
                  'A single bound actor or explicit actor selector (`actor` id or `"middle"`).',
                  `Sound source "${source!.path.join("/")}" matches ${sampled.candidates.length} actors without an actor selector; taking "${sampled.candidates[0]!.id}".`,
                  'Set `source.actor` to an actor id or `"middle"`.',
                ),
                severity: "warning",
              });
            }
            const chosen = sampled.candidates[0]!;
            worldPosition = chosen.position;
            if (sampledRoom === undefined) {
              sampledRoom =
                chosen.room ??
                sampler.roomAt?.(worldPosition, frame) ??
                sampled.room;
            }
          }
        }
      }
    } else if (source!.type === "site") {
      const sampled = sampler.siteAt(source!.path, frame);
      if (sampled !== null) {
        worldPosition = sampled.position;
        if (sampledRoom === undefined) {
          sampledRoom =
            sampled.room ?? sampler.roomAt?.(worldPosition, frame);
        }
      }
    } else {
      const sampled = sampler.regionAt(source!.path, frame);
      if (sampled !== null) {
        worldPosition = sampled.center;
        if (sampledRoom === undefined) {
          sampledRoom =
            sampled.room ?? sampler.roomAt?.(worldPosition, frame);
        }
      }
    }

    if (worldPosition === null) {
      sampleCache.set(frame, null);
      return null;
    }

    const invListener: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.inverse(listener);
    const localPoint: IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.preparePoint(invListener)(worldPosition);

    // Preserve minimum distance floor on extended region sources so reference
    // distance attenuation never diverges inside the region; angular spread
    // beyond half-spread is applied in `preparePlacedGains`.
    let adjusted: IAutoMovieVector3 = localPoint;
    if (
      source!.type === "region" &&
      spreadValid &&
      source!.spreadMeters! > 0
    ) {
      const minRadius: number = source!.spreadMeters! * 0.5;
      const dist: number = AutoMovieGeometryMath.hypot(
        localPoint.x,
        localPoint.y,
        localPoint.z,
      );
      if (dist < minRadius) {
        if (dist > 1e-9) {
          const scale: number = minRadius / dist;
          adjusted = {
            x: localPoint.x * scale,
            y: localPoint.y * scale,
            z: localPoint.z * scale,
          };
        } else {
          adjusted = { x: 0, y: 0, z: -minRadius };
        }
      }
    }

    const point: ISampledPoint = {
      frame,
      position: adjusted,
      room: sampledRoom,
      cut: isCut,
    };
    sampleCache.set(frame, point);
    return point;
  }

  /** Adaptively subdivide one continuous segment `[a, b]` until midpoint error and room match. */
  function collectSegment(
    aFrame: number,
    bFrame: number,
    startsWithCut: boolean,
    out: ISampledPoint[],
  ): void {
    const a: ISampledPoint | null = sampleAt(aFrame, startsWithCut);
    if (aFrame === bFrame) {
      if (a !== null) out.push(a);
      return;
    }
    const b: ISampledPoint | null = sampleAt(bFrame, false);
    if (a !== null) out.push(a);

    function subdivide(
      leftFrame: number,
      leftPt: ISampledPoint | null,
      rightFrame: number,
      rightPt: ISampledPoint | null,
      depth: number,
    ): void {
      if (rightFrame - leftFrame <= 1 || depth >= 6) return;
      const midFrame: number = Math.floor((leftFrame + rightFrame) / 2);
      const midPt: ISampledPoint | null = sampleAt(midFrame, false);
      if (leftPt === null || rightPt === null || midPt === null) {
        subdivide(leftFrame, leftPt, midFrame, midPt, depth + 1);
        if (midPt !== null) out.push(midPt);
        subdivide(midFrame, midPt, rightFrame, rightPt, depth + 1);
        return;
      }
      const share: number = (midFrame - leftFrame) / (rightFrame - leftFrame);
      const interp: IAutoMovieVector3 = {
        x: leftPt.position.x + (rightPt.position.x - leftPt.position.x) * share,
        y: leftPt.position.y + (rightPt.position.y - leftPt.position.y) * share,
        z: leftPt.position.z + (rightPt.position.z - leftPt.position.z) * share,
      };
      const posErr: number = positionDeviation(midPt.position, interp);
      const angErr: number = directionDeviation(midPt.position, interp);
      const roomChanged: boolean =
        midPt.room !== leftPt.room || midPt.room !== rightPt.room;
      if (
        posErr > KEY_POSITION_TOLERANCE ||
        angErr > KEY_ANGLE_TOLERANCE ||
        roomChanged
      ) {
        subdivide(leftFrame, leftPt, midFrame, midPt, depth + 1);
        out.push(midPt);
        subdivide(midFrame, midPt, rightFrame, rightPt, depth + 1);
      }
    }

    subdivide(aFrame, a, bFrame, b, 0);
    if (b !== null) out.push(b);
  }

  const collected: ISampledPoint[] = [];
  if (sampleFrames !== undefined && sampleFrames.length > 0) {
    for (const frame of sampleFrames) {
      const pt: ISampledPoint | null = sampleAt(frame, cutSet.has(frame));
      if (pt !== null) collected.push(pt);
    }
  } else if (endFrame > startFrame) {
    const sortedCuts: number[] = [...cutSet].sort((a, b): number => a - b);
    let segStart: number = startFrame;
    let isCutStart: boolean = false;
    for (const cut of sortedCuts) {
      collectSegment(segStart, cut - 1, isCutStart, collected);
      segStart = cut;
      isCutStart = true;
    }
    collectSegment(segStart, endFrame - 1, isCutStart, collected);
  }

  if (collected.length === 0) {
    warnings.push({
      ...productionSoundFinding(
        "coverage",
        `${path}.source`,
        source.path.join("/"),
        `An existing ${source.type} in the scene.`,
        `Sound source ${source.type} "${source.path.join("/")}" could not be resolved on frames [${startFrame}, ${endFrame}).`,
        "Reference a staged body, site, or region present during this span.",
      ),
      severity: "warning",
    });
    return {
      place: undefined,
      room: explicitRoom,
      roomSpans:
        explicitRoom === undefined
          ? []
          : [{ startFrame, endFrame, room: explicitRoom }],
      warnings,
    };
  }

  const keys: IAutoMovieSoundPlace.IKey[] = collected.map(
    (pt): IAutoMovieSoundPlace.IKey => ({
      frame: pt.frame,
      position: pt.position,
      ...(pt.cut ? { cut: true } : {}),
    }),
  );

  // Build contiguous room spans across `[startFrame, endFrame)` so a source
  // crossing between rooms drives each room send over its actual span.
  const roomSpans: resolveSoundSource.IRoomSpan[] = [];
  let derivedRoom: string | undefined = explicitRoom;
  if (explicitRoom !== undefined) {
    roomSpans.push({ startFrame, endFrame, room: explicitRoom });
  } else {
    for (let i: number = 0; i < collected.length; ++i) {
      const cur = collected[i]!;
      if (derivedRoom === undefined && cur.room !== undefined) {
        derivedRoom = cur.room;
      }
      const spanStart: number = i === 0 ? startFrame : cur.frame;
      const spanEnd: number =
        i + 1 < collected.length ? collected[i + 1]!.frame : endFrame;
      if (spanEnd <= spanStart) continue;
      const prev = roomSpans[roomSpans.length - 1];
      if (prev !== undefined && prev.room === cur.room) {
        roomSpans[roomSpans.length - 1] = {
          startFrame: prev.startFrame,
          endFrame: spanEnd,
          room: prev.room,
        };
      } else {
        roomSpans.push({
          startFrame: spanStart,
          endFrame: spanEnd,
          room: cur.room,
        });
      }
    }
  }

  const validRef: number | undefined = refValid
    ? source.referenceMeters
    : undefined;
  return {
    place: {
      keys: keys as [IAutoMovieSoundPlace.IKey, ...IAutoMovieSoundPlace.IKey[]],
      ...(validRef === undefined ? {} : { referenceMeters: validRef }),
    },
    room: derivedRoom,
    roomSpans,
    warnings,
  };
}

export namespace resolveSoundSource {
  export interface IActorSample {
    readonly id: string;
    readonly position: IAutoMovieVector3;
    readonly room?: string;
  }

  export interface IRoomSpan {
    readonly startFrame: number;
    readonly endFrame: number;
    readonly room: string | undefined;
  }

  export interface ISampler {
    listenerAt(frame: number): IAutoMovieRigidTransform | null;
    cutFrames?(startFrame: number, endFrame: number): readonly number[];
    roomAt?(point: IAutoMovieVector3, frame: number): string | undefined;
    bodyAt(
      path: readonly [string, ...string[]],
      frame: number,
      actor?: string,
    ): {
      readonly candidates: readonly IActorSample[];
      readonly room?: string;
    } | null;
    siteAt(
      path: readonly [string, ...string[]],
      frame: number,
    ): {
      readonly position: IAutoMovieVector3;
      readonly room?: string;
    } | null;
    regionAt(
      path: readonly [string, ...string[]],
      frame: number,
    ): {
      readonly center: IAutoMovieVector3;
      readonly room?: string;
    } | null;
  }

  export interface IProps {
    readonly path: string;
    readonly startFrame: number;
    readonly endFrame: number;
    readonly explicitPlace?: IAutoMovieSoundPlace;
    readonly explicitRoom?: string;
    readonly source?: IAutoMovieSoundSource;
    readonly sampleFrames?: readonly number[];
    readonly sampler: ISampler;
  }

  export interface IResolved {
    readonly place: IAutoMovieSoundPlace | undefined;
    readonly room: string | undefined;
    readonly roomSpans: readonly IRoomSpan[];
    readonly warnings: readonly IAutoMovieConstraintError[];
  }
}
