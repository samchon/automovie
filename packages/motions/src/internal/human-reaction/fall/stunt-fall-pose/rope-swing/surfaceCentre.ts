import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../../../../authoring/AutoMovieMotionHumanFrame";
import { refusal as ropeLineRefusal } from "../../../../rope/rope-line/refusal";

/**
 * The world centre of a fixed prop's surface affordance.
 */
export function surfaceCentre(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  id: string,
): IAutoMovieVector3 {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const surface: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean => item.id === id,
    );
  if (surface === undefined || reader.prop.motion !== undefined)
    throw ropeLineRefusal(
      "surface",
      id,
      `${subject} has no fixed surface ${id}`,
    );
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: {
      type: "offset",
      of: { type: "root", entity: subject },
      transform: {
        position: surface.frame.translation,
        rotation: surface.frame.rotation,
      },
    },
  })(0).position;
}
