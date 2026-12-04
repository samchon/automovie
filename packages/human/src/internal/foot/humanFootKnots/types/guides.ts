import type { AutoMovieVector3Tuple, IAutoMovieHumanFootBody, IAutoMovieHumanFootFrame, IAutoMovieHumanFootGuide, IAutoMovieHumanFootKnots, IAutoMovieHumanFootWebLine } from "@automovie/interface";
import { AutoMovieHumanFootGuide } from "../../../../generation/AutoMovieHumanFootGuide";

import { GUIDES } from "../GUIDES";
import { knots } from "../knots";

export function guides(
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): IAutoMovieHumanFootBody.IGuides {
  function guide(
    name: keyof IAutoMovieHumanFootBody.IGuides,
  ): IAutoMovieHumanFootGuide.IGuide {
    return AutoMovieHumanFootGuide.of(
      frame,
      line,
      GUIDES[name].flatMap(
        (r: IAutoMovieHumanFootKnots.Region): AutoMovieVector3Tuple[] =>
          knots(r, frame, line),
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
