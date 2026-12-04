import {
  IAutoMovieLight,
  type IAutoMovieLightChannelProperty,
  type IAutoMovieLightOverride,
  type IAutoMovieLightPointer,
  type IAutoMovieShotLightingInput,
} from "@automovie/interface";
import { parseAnimationLightPointer } from "../../animation-channels/lightPointer";
import { AutoMovieEngineText } from "../../../text/AutoMovieEngineText";
import {
  AutoMovieEngineLightChannelProperties,
} from "../../../resolve/AutoMovieEngineLightChannelProperties";
import { AutoMovieEngineSequence } from "../../../resolve/AutoMovieEngineSequence";
import { applyLightOverride } from "./applyLightOverride";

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
): IAutoMovieLight[] {
  const staged: Map<string, IAutoMovieLight> = new Map(
    input.lights.map((light: IAutoMovieLight): [string, IAutoMovieLight] => [
      light.id,
      light,
    ]),
  );
  const overrides: Map<string, IAutoMovieLightOverride> = new Map<
    string,
    IAutoMovieLightOverride
  >();

  for (const clip of input.clips)
    for (const { channel, value } of AutoMovieEngineSequence.prepareSampleClip(
      clip,
    ).sample(input.seconds)) {
      const target: IAutoMovieLightPointer | null =
        channel.kind === "pointer"
          ? parseAnimationLightPointer(channel.pointer)
          : null;
      if (target === null)
        throw new Error(
          `light clip "${clip.id}" track must address /lights/<id>/<property>`,
        );
      const light: IAutoMovieLight | undefined = staged.get(target.light);
      if (light === undefined)
        throw new Error(
          `light clip "${clip.id}" addresses missing light "${target.light}"`,
        );
      const property: IAutoMovieLightChannelProperty =
        AutoMovieEngineLightChannelProperties[target.property];
      if (!property.carries(light.type))
        throw new Error(
          `light clip "${clip.id}" addresses "${target.property}", which ${AutoMovieEngineText.withArticle(light.type)} light does not carry`,
        );
      const carried: IAutoMovieLightOverride | undefined = overrides.get(
        target.light,
      );
      const override: IAutoMovieLightOverride = carried ?? {};
      if (carried === undefined) overrides.set(target.light, override);
      property.write(override, value);
    }

  return input.lights.map((light: IAutoMovieLight): IAutoMovieLight => {
    const override: IAutoMovieLightOverride | undefined = overrides.get(
      light.id,
    );
    return override === undefined
      ? light
      : applyLightOverride(light, override);
  });
}
