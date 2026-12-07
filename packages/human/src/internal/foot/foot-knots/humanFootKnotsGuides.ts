import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootKnots,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootGuideOf } from "../foot-guide/humanFootGuideOf";
import { HUMAN_FOOT_KNOTS_GUIDES } from "./HUMAN_FOOT_KNOTS_GUIDES";
import { humanFootKnots } from "./humanFootKnots";

/**
 * The five guides of a foot, each its regions' knots joined by the guide's
 * own spline.
 *
 * @param frame The foot's frame.
 * @param line The foot's web line.
 * @returns The guides.
 */
export function humanFootKnotsGuides(
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): IAutoMovieHumanFootBody.IGuides {
  function guide(
    name: keyof IAutoMovieHumanFootBody.IGuides,
  ): IAutoMovieHumanFootGuide.IGuide {
    return humanFootGuideOf(
      frame,
      line,
      HUMAN_FOOT_KNOTS_GUIDES[name].flatMap(
        (r: IAutoMovieHumanFootKnots.Region): AutoMovieVector3Tuple[] =>
          humanFootKnots(r, frame, line),
      ),
    );
  }

  return {
    crest: guide("crest"),
    lateral: guide("lateral"),
    contactLateral: guide("contactLateral"),
    contactMedial: guide("contactMedial"),
    medial: guide("medial"),
  };
}
