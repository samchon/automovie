import { isDeepStrictEqual } from "node:util";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";

/**
 * Compare what a composition declares with the channels its take publishes:
 * each person, object, water, cloth and law is there, and each sampled channel
 * has a value for every frame. What a finding of the take already names is not
 * told again.
 *
 * No law is named, so one added to the package is checked from its first day.
 * Whether a thing moves is for its declaration to say. Only water is asked
 * here, because a take stores still water once and without spray.
 *
 * @param composition The composition the take performs.
 * @param take The computed take, or the one read back from its bytes.
 * @returns What is missing, one line each; empty when nothing is.
 */
export function checkTakeChannels(composition: IPlaygroundComposition, take: ITake): string[] {
  const findings: string[] = [];
  const told: Set<string> = new Set();
  for (const error of take.errors ?? []) {
    if (error.domain === "motion") told.add(error.performer);
    if (error.location?.subject !== undefined) told.add(error.location.subject);
  }
  function expect(
    kind: string,
    declared: readonly string[] | undefined,
    published: readonly string[] | undefined,
  ): void {
    for (const subject of new Set(declared))
      if (!told.has(subject) && published?.includes(subject) !== true)
        findings.push(`${kind} ${subject} is declared and missing from the take`);
  }
  const named = (items: readonly { subject: string }[] | undefined): string[] | undefined =>
    items?.map(({ subject }) => subject);

  const motion: IPlaygroundComposition.IEntityMotion | undefined = composition.entityMotion;
  const water: string[] | undefined = named(motion === undefined ? composition.water : motion.water);
  expect("object", named(composition.objects), take.props);
  expect("water", water, named(take.water));
  if (motion === undefined) {
    expect("performer", named(composition.performers), named(take.figures));
    expect("garment", named(composition.garments), named(take.textiles));
  } else {
    const { cloth, fractures, movements } = motion;
    if (cloth !== undefined) expect("cloth", [cloth.subject], named(take.cloth && [take.cloth]));
    expect("the motion of", [
      ...movements.flatMap(({ subjects }) => subjects),
      ...(fractures ?? []).map(({ subject }) => subject),
      ...(cloth === undefined ? [] : [cloth.subject, cloth.capsule]),
      ...(water ?? []),
    ], named(take.timeline.tracks));
  }

  const { frames, values } = take.track;
  const { width } = SceneTrack.prepare(take.track);
  if (values.length !== width * frames)
    findings.push(`the track holds ${values.length} values for ${frames} frames of ${width}`);
  function sampled(channel: string, count: number): void {
    if (count !== frames) findings.push(`${channel} has ${count} samples for ${frames} frames`);
  }
  for (const { subject, frames: faces } of take.faces ?? []) sampled(`the face of ${subject}`, faces.length);
  for (const cloth of [...(take.textiles ?? []), ...(take.cloth === undefined ? [] : [take.cloth])]) {
    sampled(`cloth ${cloth.subject}`, cloth.frames.length);
    if (cloth.frames.some(({ mesh }) => mesh.positions.length === 0))
      findings.push(`cloth ${cloth.subject} has a frame without a mesh`);
  }
  for (const { subject, surfaces, spray } of take.water ?? []) {
    if (surfaces.length === 0 || surfaces.some(({ mesh }) => mesh.positions.length === 0))
      findings.push(`water ${subject} has no mesh`);
    if (surfaces.length !== 1) sampled(`water ${subject}`, surfaces.length);
    if (spray !== undefined) sampled(`the spray of ${subject}`, spray.length);
    if (frames > 1 && !checkTakeChannels.changes(surfaces.map(({ mesh }) => mesh.positions)) &&
        !checkTakeChannels.changes((spray ?? []).map((sample) => sample?.particles ?? [])))
      findings.push(`water ${subject} stands still throughout the take`);
  }
  return findings;
}

export namespace checkTakeChannels {
  /** Whether any sample differs from the first. */
  export function changes(samples: readonly unknown[]): boolean {
    return samples.some((sample: unknown): boolean => !isDeepStrictEqual(sample, samples[0]));
  }
}
