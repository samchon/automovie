import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { preserveHumanSettlement } from "../part-composition/preserveHumanSettlement";

/** Bind a translated grasp marker for candidate geometry, keeping the solid fixed. */
export function atGripPoint(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  affordance: IAutoMovieAffordance,
  shift: number,
  aperture?: number,
): IAutoMovieMotionHumanActionContext {
  const original: IAutoMovieMotionHumanProp = reader.prop;
  const bound: IAutoMovieMotionHumanPropReader = {
    ...reader,
    prop: {
      ...original,
      affordances: original.affordances!.map(
        (site: IAutoMovieAffordance): IAutoMovieAffordance =>
          site !== affordance
            ? site
            : {
                ...site,
                ...(aperture === undefined ? {} : { aperture }),
                frame: {
                  ...site.frame,
                  translation: AutoMovieCoreVector3.add(
                    site.frame.translation,
                    AutoMovieCoreQuaternion.rotateVector(site.frame.rotation, {
                      x: shift,
                      y: 0,
                      z: 0,
                    }),
                  ),
                },
              },
      ),
    },
  };
  return preserveHumanSettlement(context, {
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === original.subject ? bound : context.prop(subject),
  });
}
