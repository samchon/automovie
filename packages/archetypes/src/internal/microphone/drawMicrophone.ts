import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { MICROPHONE_HANDLE } from "./MICROPHONE_HANDLE";
import { MICROPHONE_JAW } from "./MICROPHONE_JAW";
import { drawDeskBase } from "./drawDeskBase";

/** The parts of a kind whose sizes come from several dimensions. */
export function drawMicrophone(
  kind: AutoMovieArchetypeMicrophone.Kind,
): readonly Drawing[] {
  if (kind === "handheld") return [{ part: "handle", form: MICROPHONE_HANDLE }];
  if (kind === "lavalier") return [{ part: "jawFront", form: MICROPHONE_JAW }];
  if (kind === "deskStand")
    return [
      {
        part: "base",
        form: drawDeskBase<Dimension>({
          foot: scaled(0.5, quantity("baseDiameter")),
          top: scaled(0.5, quantity("topDiameter")),
          low: quantity("rubberThickness"),
          high: quantity("baseHeight"),
        }),
      },
    ];
  return [];
}
type Dimension = AutoMovieArchetypeMicrophone.Dimension;

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;
