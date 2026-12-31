import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryKeyframesOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieLight,
  IAutoMovieShotLightingInput,
} from "@automovie/interface";

import { withArticle } from "./withArticle";

const { SCENE_CHANNELS, prepareChannelWriter, resolveChannel } =
  AutoMovieGeometryAnimationChannelsOperations;
const LIGHT_MOTION_CHANNELS: typeof SCENE_CHANNELS = {
  type: "record",
  fields: { lights: SCENE_CHANNELS.fields.lights! },
};
const ClipPlaybackInputError = AutoMovieGeometryKeyframesOperations.ClipPlaybackInputError;
const prepareSampleClip = AutoMovieGeometryKeyframesOperations.prepareSampleClip;

/**
 * Apply sampled shot-light channels to staged lights in staging order.
 *
 * Each track must name a canonical pointer to an existing light and an
 * animatable property carried by its light kind. Untouched lights are
 * returned by reference. Reconstructed lights retain unanimated fields. Admit
 * shots before resolving their producer uniqueness.
 */
export function resolveShotLighting(
  input: IAutoMovieShotLightingInput,
): IAutoMovieShotLightingInput.IResult {
  let scene: Pick<IAutoMovieShotLightingInput, "lights"> = {
    lights: input.lights,
  };
  const write = prepareChannelWriter(scene);
  const errors: IAutoMovieConstraintError[] = [];
  for (const [index, clip] of input.clips.entries()) {
    const path: string = `$shot.lightMotions[${index}]`;
    let prepared: ReturnType<typeof prepareSampleClip>;
    try {
      prepared = prepareSampleClip(clip, path);
    } catch (error) {
      if (!(error instanceof ClipPlaybackInputError)) throw error;
      errors.push(
        lightError({
          kind: error.kind,
          path: error.path,
          value: error.value,
          expected: "The light motion clip has sampleable tracks.",
          reason: error.message,
          fix: "Correct the named light motion track or clip duration.",
        }),
      );
      continue;
    }
    for (
      const [track, { channel, value }] of
      prepared.sample(input.seconds).entries()
    ) {
      const channelPath: string = `${path}.tracks[${track}].channel`;
      const { interpolation } = clip.tracks[track]!;
      const target: ReturnType<typeof resolveChannel> = resolveChannel(
        scene,
        LIGHT_MOTION_CHANNELS,
        { channel, interpolation },
      );
      if (target.type === "target") {
        scene = write(target, value);
        continue;
      }
      if (target.type === "address")
        errors.push(lightError({
          kind: "type",
          path: channelPath,
          value: channel,
          expected: "A canonical /lights/<id>/<property> pointer.",
          reason: `light clip "${clip.id}" track must address /lights/<id>/<property>`,
          fix: "Use a light pointer naming the intended light and property.",
        }));
      else if (target.type === "missing")
        errors.push(lightError({
          kind: "type",
          path: channelPath,
          value: channel,
          location: { subject: target.member },
          expected: "The pointer addresses a light in this staging.",
          reason: `light clip "${clip.id}" addresses missing light "${target.member}"`,
          fix: "Stage the named light or change the pointer to a staged light.",
        }));
      else if (target.type === "other")
        errors.push(lightError({
          kind: "type",
          path: channelPath,
          value: channel,
          location: { subject: target.member },
          expected: "The selected light kind carries the animated property.",
          reason: `light clip "${clip.id}" addresses "${target.key}", which ${withArticle(target.kind)} light does not carry`,
          fix: "Choose an animatable property on this light or select a compatible light.",
        }));
      else
        errors.push(lightError({
          kind: "type",
          path: channelPath,
          value: channel,
          expected: "A property that changes while the light plays, in samples of its own shape.",
          reason: `light clip "${clip.id}" ${target.reason}`,
          fix: "Choose an animatable property on this light and give the track its value type.",
        }));
    }
  }

  const value: IAutoMovieLight[] = [...scene.lights];
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

function lightError(
  error: Omit<IAutoMovieConstraintError, "domain" | "severity">,
): IAutoMovieConstraintError {
  return { ...error, domain: "constraint", severity: "error" };
}
