import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { LIE_ON_SURFACE_STAGE } from "./LIE_ON_SURFACE_STAGE";
import { cutsFrom } from "./cutsFrom";
import { prepareFloorBase } from "./prepareFloorBase";

/** Goes between the edge seat and the lying surface, by way of the side. */
export function floorLieOnSurface(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieOnSurface>,
): ReturnType<typeof prepare> {
  const { prop, surface, edge, position, rise, hold, manner }: IAutoMovieMotionHumanLieOnSurface =
    context.params;
  const start: string = rise === true ? "sitUp" : "lowering";
  const lain: "supine" | "lateral" = position ?? "supine";
  const end: string = rise === true ? "seated" : lain;
  const times: readonly string[] =
    lain === "supine" ? ["lateral", end] : [end];
  const length: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: LIE_ON_SURFACE_STAGE,
  };
  return prepare(context, {
    timing: {
      phases: [
        { name: start, length },
        ...(lain === "supine" ? [{ name: "lateral", length }] : []),
        { name: end, length: 0 },
        { name: "settled", length: hold ?? 0, still: true },
      ],
      manner,
    },
    operands: [
      AutoMovieMotionHumanBase.lieOn({
        prop,
        surface,
        edge,
        position,
        rise,
        start,
        times,
      }),
    ],
    decisive: "settled",
    interrupts: cutsFrom("settled"),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("lieOn");
