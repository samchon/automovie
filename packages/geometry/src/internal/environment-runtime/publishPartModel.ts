import type {
  IAutoMovieCompilerModel,
  IAutoMovieModelPublication,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { MODEL_STRUCTURE } from "../model-runtime/MODEL_STRUCTURE";
import { PUBLISH_PART } from "../model-runtime/PUBLISH_PART";
import { statedLaws } from "../model-runtime/statedLaws";
import { finishPartMass } from "../part-model/finishPartMass";
import type { IEnvironmentInput } from "./IEnvironmentInput";

/**
 * Publish a compiled part model into the environment's `IEnvironmentInput.IModel` record using
 * the installed model service's internal `PUBLISH_PART` hook, finishing per-part mass once.
 */
export function publishPartModel(
  modelService: IAutoMovieCompilerModel,
  compiled: IAutoMovieGeometryPartCompiled,
): IEnvironmentInput.IModel {
  const service = modelService as IAutoMovieCompilerModel & {
    [PUBLISH_PART]?: (record: IModelRecord) => IAutoMovieModelPublication;
    [MODEL_STRUCTURE]?: (publication: IAutoMovieModelPublication) => (() => string) | undefined;
  };
  if (!service[PUBLISH_PART])
    throw new Error("Missing installed model service");
  const { scene, fixedParts, joints, solids, forms, model: physical, features, contacts, moments, unweighed, statedRig } =
    finishPartMass(compiled, "model");
  const laws = statedLaws(joints, statedRig);
  const record: IModelRecord = {
    model: physical,
    scene,
    features,
    joints,
    solids,
    ...(forms && { forms }),
    contacts,
    moments,
    unweighed,
    laws,
    ...(statedRig && { statedRig }),
    links: Object.fromEntries(joints.flatMap(({ id, parts }) => parts.map((part) => [part, id]))),
    sites: physical.affordances.map((affordance) => {
      const site = compiled.sites[affordance.id]!;
      return {
        id: affordance.id,
        link: site.link,
        affordance: {
          ...affordance,
          frame: site.link === compiled.rootLink ? site.restFrame : site.frame,
        },
      };
    }),
  };
  const publication: IAutoMovieModelPublication = service[PUBLISH_PART](record);
  const structure: (() => string) | undefined = service[MODEL_STRUCTURE]?.(publication);
  const controls: Record<string, string> = Object.create(null) as Record<string, string>;
  let hasControls: boolean = false;
  for (const [name, control] of Object.entries(compiled.controls)) {
    if (control.kind === "joint") {
      controls[name] = control.target;
      hasControls = true;
    }
  }
  return {
    publication,
    ...(structure && { structure }),
    scene,
    fixed: fixedParts,
    joints,
    laws,
    solids,
    ...(hasControls && { controls }),
  };
}
