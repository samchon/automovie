import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";

/** Bind the observed prop's entry geometry for the nominal reach. */
export function prepareHumanReachObservation(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
): IAutoMovieMotionHumanActionContext {
  const time: number = context.offset;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  const frame: () => IAutoMovieRigidTransform = prepareFirstHumanBinding(
    () => prop.frame(time),
  );
  const prepareSite: IAutoMovieMotionHumanPropReader["prepareSite"] =
    prop.prepareSite?.bind(prop);
  const sites: Map<string, () => IAutoMovieRigidTransform> = new Map();
  const read: IAutoMovieMotionHumanPropReader = {
    ...prop,
    frame,
    ...(prepareSite === undefined
      ? {}
      : {
          prepareSite(id: string): () => IAutoMovieRigidTransform {
            let site: (() => IAutoMovieRigidTransform) | undefined =
              sites.get(id);
            if (site === undefined) {
              const at: (t: number) => IAutoMovieRigidTransform = prepareSite(id);
              site = prepareFirstHumanBinding(() => at(time));
              sites.set(id, site);
            }
            return site;
          },
        }),
  };
  return {
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === entity ? read : context.prop(subject),
  };
}
