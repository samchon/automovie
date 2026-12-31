import type {
  IAutoMovieResolvedRig,
} from "@automovie/interface";

interface IPreparedSoundPart {
  readonly indices: readonly number[];
  readonly restSum: number;
  readonly divisor: number;
}

interface IPreparedSoundIndex {
  readonly coordinates: IAutoMovieResolvedRig["coordinates"];
  readonly shares: IAutoMovieResolvedRig["shares"];
  readonly bySound: ReadonlyMap<string, readonly IPreparedSoundPart[]>;
}

/**
 * Sound-opening indices bound to the lifetime of each mounted rig declaration
 * (`WeakMap` releases automatically when the rig is unmounted, #8267).
 */
const RIG_SOUND_INDICES: WeakMap<
  IAutoMovieResolvedRig["rig"],
  IPreparedSoundIndex
> = new WeakMap();

function indexRigSounds(
  rig: IAutoMovieResolvedRig["rig"],
  coordinates: IAutoMovieResolvedRig["coordinates"],
  shares: IAutoMovieResolvedRig["shares"],
): ReadonlyMap<string, readonly IPreparedSoundPart[]> {
  const cached: IPreparedSoundIndex | undefined = RIG_SOUND_INDICES.get(rig);
  if (
    cached !== undefined &&
    cached.coordinates === coordinates &&
    cached.shares === shares
  ) {
    return cached.bySound;
  }

  const firstByOf: Map<string, number> = new Map();
  const byOfAxis: Map<string, Map<string, number>> = new Map();
  for (let i: number = 0; i < coordinates.length; ++i) {
    const coordinate = coordinates[i]!;
    if (!firstByOf.has(coordinate.of)) firstByOf.set(coordinate.of, i);
    if (coordinate.axis !== undefined && coordinate.axis !== null) {
      let axes = byOfAxis.get(coordinate.of);
      if (axes === undefined) {
        axes = new Map();
        byOfAxis.set(coordinate.of, axes);
      }
      if (!axes.has(coordinate.axis)) axes.set(coordinate.axis, i);
    }
  }

  const shareById: Map<string, number> = new Map();
  const rigShares = rig.shares;
  if (rigShares !== undefined) {
    for (let i: number = 0; i < rigShares.length; ++i) {
      const id: string = rigShares[i]!.id;
      if (!shareById.has(id)) shareById.set(id, i);
    }
  }

  const bySound: Map<string, readonly IPreparedSoundPart[]> = new Map();
  const rigSounds = rig.sounds;
  if (rigSounds !== undefined) {
    for (const made of rigSounds) {
      if (bySound.has(made.id)) continue;
      const parts: IPreparedSoundPart[] = [];
      for (const { of, axis, value } of made.values) {
        if (value === 0) continue;
        const at: number =
          axis === undefined
            ? (firstByOf.get(of) ?? -1)
            : (byOfAxis.get(of)?.get(axis) ?? -1);
        let indices: readonly number[];
        if (at >= 0) {
          indices = [at];
        } else {
          const shareIndex: number | undefined = shareById.get(of);
          indices =
            shareIndex === undefined
              ? []
              : Array.from(shares[shareIndex]?.coordinates ?? []);
        }
        let restSum: number = 0;
        for (let k: number = 0; k < indices.length; ++k) {
          restSum += coordinates[indices[k]!]!.rest;
        }
        parts.push({ indices, restSum, divisor: value });
      }
      bySound.set(made.id, parts);
    }
  }

  RIG_SOUND_INDICES.set(rig, { coordinates, shares, bySound });
  return bySound;
}

/**
 * How far a body stands in one of its sounds, from 0 at rest to 1 in the whole sound: the
 * mean of the parts of the way that the coordinates of the sound have gone. It is null
 * where the body has no such sound, or the sound moves nothing.
 *
 * @param rig The admitted rig of the body.
 * @param values The values of all its coordinates.
 * @param sound Id of the sound.
 */
export function soundOpening(
  { rig, coordinates, shares }: Pick<IAutoMovieResolvedRig, "rig" | "coordinates" | "shares">,
  values: ArrayLike<number>,
  sound: string,
): number | null {
  const parts: readonly IPreparedSoundPart[] | undefined = indexRigSounds(
    rig,
    coordinates,
    shares,
  ).get(sound);
  if (parts === undefined || parts.length === 0) return null;
  let total: number = 0;
  for (let p: number = 0; p < parts.length; ++p) {
    const part: IPreparedSoundPart = parts[p]!;
    let sum: number = -part.restSum;
    const indices: readonly number[] = part.indices;
    for (let k: number = 0; k < indices.length; ++k) {
      sum += values[indices[k]!]!;
    }
    total += sum / part.divisor;
  }
  return Math.min(1, Math.max(0, total / parts.length));
}
