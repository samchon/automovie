import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionSoundEvent,
  IAutoMovieResolvedCamera,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactGap } from "../contact-foley/IContactGap";
import { contactGapFinding } from "../contact-foley/contactGapFinding";
import { distanceGain } from "../sound-propagation/distanceGain";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { IReadSoundOccurrence } from "./IReadSoundOccurrence";
import type { ISoundOccurrence } from "./ISoundOccurrence";
import type { ISoundOccurrenceSample } from "./ISoundOccurrenceSample";

const inverse = AutoMovieGeometryQuaternion.inverse;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const clamp = AutoMovieGeometryMath.clamp;
const length = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Sample one occurrence at its shot-local second against the shot camera.
 *
 * The listener is not `distanceMeters` from a source that has size: it is that
 * far from the centroid. The root-mean-square distance to the source's members
 * replaces it, and serves the pan and the attenuation from one number; that
 * substitution is the whole of the extended-source model. A declared reference
 * distance that is not positive is refused.
 *
 * A contact that sounds from its bodies warns of each quantity it lacks. One that
 * declares its own source or strike needs none of what they replace.
 */
export function sampleSoundOccurrence(
  occurrence: ISoundOccurrence,
  listenerAt: (time: number) => IAutoMovieResolvedCamera,
): IAutoMovieResult<ISoundOccurrenceSample, IAutoMovieConstraintError, null> {
  const { sound }: ISoundOccurrence = occurrence;
  const reference: number = sound?.referenceMeters ?? 1;
  if (reference <= 0)
    return { success: false, value: null, errors: [productionSoundFinding(
      "range", `${occurrence.path}.sound.referenceMeters`, reference,
      "A positive distance in metres",
      `Event "${occurrence.id}" must have its own level at a positive distance.`,
      "Declare the distance at which the source is heard at its own level.",
    )] };
  const read: ReturnType<ISoundOccurrence["read"]> = occurrence.read();
  if (!read.success) return read;
  const listener: IAutoMovieResolvedCamera = listenerAt(occurrence.time);
  const { mass, contact }: IReadSoundOccurrence = read.value;
  const delta: IAutoMovieVector3 = subtract(mass.centroid, listener.position);
  const distanceMeters: number = length(delta);
  const local: IAutoMovieVector3 = rotateVector(
    inverse(listener.rotation),
    delta,
  );
  const spreadRadiusMeters: number = Math.sqrt(mass.variance);
  const rmsDistanceMeters: number = Math.hypot(
    distanceMeters,
    spreadRadiusMeters,
  );
  const direction: IAutoMovieVector3 = scale(
    local,
    1 / Math.max(rmsDistanceMeters, 1e-9),
  );
  const gaps: IContactGap[] = [];
  const struck: IAutoMovieProductionSoundEvent.IContact | undefined = contact?.(
    gaps,
  );
  const warnings: IAutoMovieConstraintError[] = sound?.source ? [] : gaps
    .filter(({ missing }): boolean => missing !== "speed" || !sound?.strike)
    .map((gap): IAutoMovieConstraintError => contactGapFinding(gap, occurrence.id, occurrence.path));
  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: {
      emitter: mass.centroid,
      listener: listener.position,
      listenerRotation: listener.rotation,
      distanceMeters,
      memberCount: mass.count,
      spreadRadiusMeters,
      rmsDistanceMeters,
      densityGain: Math.sqrt(mass.count),
      pan: clamp(direction.x, -1, 1),
      direction,
      attenuation: distanceGain(rmsDistanceMeters, reference),
      ...(sound === undefined ? {} : { sound: structuredClone(sound) }),
      ...(struck === undefined ? {} : {
        contact: { ...struck, ...(sound?.strike === undefined ? {} : { strike: { ...sound.strike } }) },
      }),
    },
  };
}
