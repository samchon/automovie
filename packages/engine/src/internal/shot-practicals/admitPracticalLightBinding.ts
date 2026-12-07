import type {
  IAutoMovieAffordance,
  IAutoMovieFlameCue,
  IAutoMovieLight,
  IAutoMovieModel,
  IAutoMoviePerformShotProps,
  IAutoMoviePointLight,
  IAutoMoviePracticalLightBinding,
  IAutoMovieSceneNode,
  IAutoMovieSpotLight,
} from "@automovie/interface";

import { AutoMovieEngineFlame } from "../../film/AutoMovieEngineFlame";
import type { IPracticalLightPlan } from "./IPracticalLightPlan";
import type { IPracticalLightRefusal } from "./IPracticalLightRefusal";
import type { IPracticalLightRefused } from "./IPracticalLightRefused";

/**
 * Admit one practical light binding against the staged lights, props and
 * models, and compile the flicker of an admitted flame cue that names it.
 *
 * The light must be a staged point or spot light. The prop must be staged,
 * its model registered, and the emitter a fixed affordance of that model. Each
 * failed condition files one finding, the light's first; a refused binding
 * compiles no flicker. A flicker the flame refuses files its message against
 * the binding.
 *
 * @param binding The binding.
 * @param index The binding's index in the shot's practical lights.
 * @param scene The staged lights, nodes and models by id, and the shot's
 *   flame cues and duration.
 * @returns The admitted plan, or the findings that refuse the binding.
 */
export function admitPracticalLightBinding(
  binding: IAutoMoviePracticalLightBinding,
  index: number,
  scene: {
    lights: ReadonlyMap<string, IAutoMovieLight>;
    nodes: ReadonlyMap<string, IAutoMovieSceneNode>;
    models: ReadonlyMap<string, IAutoMovieModel>;
    flames: IAutoMoviePerformShotProps["flames"];
    duration: number;
  },
): IPracticalLightPlan | IPracticalLightRefused {
  const path: string = `$input.practicalLights[${index}]`;
  const refusals: IPracticalLightRefusal[] = [];
  const candidate: IAutoMovieLight | undefined = scene.lights.get(
    binding.light,
  );
  const light: IAutoMoviePointLight | IAutoMovieSpotLight | undefined =
    candidate?.type === "point" || candidate?.type === "spot"
      ? candidate
      : undefined;
  if (light === undefined)
    refusals.push({
      path: `${path}.light`,
      expected: "must name a staged point or spot light",
      value: binding.light,
    });

  const prop: IAutoMovieSceneNode | undefined = scene.nodes.get(binding.prop);
  const model: IAutoMovieModel | undefined =
    prop === undefined ? undefined : scene.models.get(prop.model);
  const emitter: IAutoMovieAffordance | undefined = model?.affordances?.find(
    (item: IAutoMovieAffordance): boolean => item.id === binding.emitter,
  );
  if (prop === undefined)
    refusals.push({
      path: `${path}.prop`,
      expected: "must name a staged prop",
      value: binding.prop,
    });
  else if (model === undefined)
    refusals.push({
      path: `${path}.prop`,
      expected: "must name a prop with a registered model",
      value: prop.model,
    });
  else if (emitter === undefined || emitter.rides !== undefined)
    refusals.push({
      path: `${path}.emitter`,
      expected: "must name a fixed affordance of the prop model",
      value: binding.emitter,
    });

  if (
    refusals.length !== 0 ||
    light === undefined ||
    prop === undefined ||
    emitter === undefined
  )
    return { success: false, refusals };

  // A flame cue naming this binding makes the light flicker with it; the
  // binding's `on` stays authoritative for when both burn.
  const flame: IAutoMovieFlameCue | undefined = scene.flames?.find(
    (cue: IAutoMovieFlameCue): boolean => cue.light === binding.id,
  );
  try {
    return {
      success: true,
      index,
      binding,
      path,
      prop,
      input: {
        id: binding.id,
        duration: scene.duration,
        light,
        emitter,
        sampleTimes: binding.sampleTimes,
        on: binding.on,
        ...(flame === undefined
          ? {}
          : {
              flicker: AutoMovieEngineFlame.compileAutoMovieFlameFlicker(
                { ...flame, on: binding.on },
                scene.duration,
              ),
            }),
      },
    };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      success: false,
      refusals: [{ path, expected: error.message, value: binding }],
    };
  }
}
