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

/**
 * Derive an `IAutoMovieSoundPlace` and optional room id for a dialogue line,
 * sound cue, or room-tone bed from its `IAutoMovieSoundSource` (#8847).
 *
 * Explicit `place` keys ALWAYS override `source` with zero source sampling work.
 * For `body`, `site`, and `region` sources, samples world positions at key
 * frames across `[startFrame, endFrame)` relative to the listener frame,
 * handles multi-actor speaker ambiguity (`actor` id vs `"middle"` vs omitted
 * warning + first actor), preserves `spreadMeters` for extended regions so they
 * do not collapse to a single point, and applies `referenceMeters` once.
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
      warnings: [],
    };
  }
  if (source === undefined) {
    return {
      place: undefined,
      room: explicitRoom,
      warnings: [],
    };
  }

  const warnings: IAutoMovieConstraintError[] = [];
  if (
    source.referenceMeters !== undefined &&
    // Reject nonpositive or infinite reference distance before dividing.
    (source.referenceMeters <= 0 || source.referenceMeters === Infinity)
  ) {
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
  if (
    source.spreadMeters !== undefined &&
    // Reject negative or infinite spatial spread before scaling.
    (source.spreadMeters < 0 || source.spreadMeters === Infinity)
  ) {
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

  let frames: readonly number[];
  if (sampleFrames !== undefined && sampleFrames.length > 0) {
    frames = sampleFrames;
  } else if (endFrame > startFrame + 1) {
    const cuts: readonly number[] =
      sampler.cutFrames?.(startFrame, endFrame) ?? [];
    if (cuts.length === 0) {
      frames = [startFrame, endFrame - 1];
    } else {
      const set: Set<number> = new Set([startFrame, endFrame - 1]);
      for (const cut of cuts) {
        if (cut > startFrame && cut < endFrame) {
          set.add(cut - 1);
          set.add(cut);
        }
      }
      frames = [...set].sort((a, b): number => a - b);
    }
  } else {
    frames = [startFrame];
  }

  let ambiguityWarned: boolean = false;
  let derivedRoom: string | undefined = explicitRoom;
  const keys: IAutoMovieSoundPlace.IKey[] = [];

  for (const frame of frames) {
    const listener: IAutoMovieRigidTransform | null =
      sampler.listenerAt(frame);
    if (listener === null) continue;

    let worldPosition: IAutoMovieVector3 | null = null;
    if (source.type === "body") {
      const sampled = sampler.bodyAt(source.path, frame, source.actor);
      if (sampled !== null) {
        if (sampled.candidates.length === 1) {
          worldPosition = sampled.candidates[0]!.position;
        } else if (sampled.candidates.length > 1) {
          if (source.actor === "middle") {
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
          } else if (source.actor !== undefined) {
            const matched = sampled.candidates.find(
              (c): boolean => c.id === source.actor,
            );
            worldPosition = matched?.position ?? sampled.candidates[0]!.position;
          } else {
            if (!ambiguityWarned) {
              ambiguityWarned = true;
              warnings.push({
                ...productionSoundFinding(
                  "coverage",
                  `${path}.source.actor`,
                  source.path.join("/"),
                  "A single bound actor or explicit actor selector (`actor` id or `\"middle\"`).",
                  `Sound source "${source.path.join("/")}" matches ${sampled.candidates.length} actors without an actor selector; taking "${sampled.candidates[0]!.id}".`,
                  "Set `source.actor` to an actor id or `\"middle\"`.",
                ),
                severity: "warning",
              });
            }
            worldPosition = sampled.candidates[0]!.position;
          }
        }
        if (derivedRoom === undefined && sampled.room !== undefined) {
          derivedRoom = sampled.room;
        }
      }
    } else if (source.type === "site") {
      const sampled = sampler.siteAt(source.path, frame);
      if (sampled !== null) {
        worldPosition = sampled.position;
        if (derivedRoom === undefined && sampled.room !== undefined) {
          derivedRoom = sampled.room;
        }
      }
    } else {
      const sampled = sampler.regionAt(source.path, frame);
      if (sampled !== null) {
        worldPosition = sampled.center;
        if (derivedRoom === undefined && sampled.room !== undefined) {
          derivedRoom = sampled.room;
        }
      }
    }

    if (worldPosition === null) continue;
    const invListener: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.inverse(listener);
    const localPoint: IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.preparePoint(invListener)(worldPosition);

    // Preserve spatial spread on extended region sources so the source does not
    // collapse to a single near-zero point inside the listener.
    let adjusted: IAutoMovieVector3 = localPoint;
    if (
      source.type === "region" &&
      source.spreadMeters !== undefined &&
      source.spreadMeters > 0 &&
      source.spreadMeters < Infinity
    ) {
      const minRadius: number = source.spreadMeters / 2;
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

    keys.push({ frame, position: adjusted });
  }

  if (keys.length === 0) {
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
      room: derivedRoom,
      warnings,
    };
  }

  const validRef: number | undefined =
    source.referenceMeters !== undefined &&
    source.referenceMeters > 0 &&
    source.referenceMeters < Infinity
      ? source.referenceMeters
      : undefined;
  return {
    place: {
      keys: keys as [IAutoMovieSoundPlace.IKey, ...IAutoMovieSoundPlace.IKey[]],
      ...(validRef === undefined ? {} : { referenceMeters: validRef }),
    },
    room: derivedRoom,
    warnings,
  };
}

export namespace resolveSoundSource {
  export interface IActorSample {
    readonly id: string;
    readonly position: IAutoMovieVector3;
  }

  export interface ISampler {
    listenerAt(frame: number): IAutoMovieRigidTransform | null;
    cutFrames?(startFrame: number, endFrame: number): readonly number[];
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
    readonly warnings: readonly IAutoMovieConstraintError[];
  }
}
