import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { statedLaws } from "../model-runtime/statedLaws";

/** Read the assembled tables directly, keeping joints and moving sites in their local frames. */
export function partModelRecord(compiled: IAutoMovieGeometryPartCompiled): IModelRecord {
  const { model, scene, features, joints, solids, forms, contacts, moments, unweighed, statedRig } = compiled;
  return {
    model, scene, features, joints, solids, contacts, moments, unweighed: compiled.unknownMass ?? unweighed,
    ...(compiled.sceneJointIds && { sceneJointIds: compiled.sceneJointIds }),
    ...(forms && { forms }),
    ...(statedRig && { statedRig }),
    substances: compiled.substances,
    laws: statedLaws(joints, statedRig),
    links: Object.fromEntries(joints.flatMap(({ id, parts }) => parts.map((part) => [part, id]))),
    sites: model.affordances.map((affordance) => {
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
}
