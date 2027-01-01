import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLight } from "../../../templates/props/AutoMovieArchetypeLight";
import { AutoMovieArchetypeCandle } from "../../../templates/props/AutoMovieArchetypeCandle";
import { AutoMovieArchetypeFireTorch } from "../../../templates/props/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../../../templates/props/AutoMovieArchetypeLantern";
import { AutoMovieArchetypePendantLamp } from "../../../templates/props/AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "../../../templates/props/AutoMovieArchetypeStandingLamp";

/** Apply finish overrides only after selecting the sized light. */
export function declareLightPart(params: AutoMovieArchetypeLight.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "candle", color, colors, kg = params.mass } = params;
  const finish = (piece: string) => ({
    ...(kg === undefined ? {} : { kg }),
    ...(color === undefined && colors === undefined ? {} : {
      colors: { ...(color === undefined ? {} : { [piece]: color }), ...colors },
    }),
  });
  if (kind === "candle")
    return AutoMovieArchetypeCandle.part({ ...params, ...finish("wax") });
  if (kind === "fireTorch")
    return AutoMovieArchetypeFireTorch.part({ ...params, ...finish("shaft") });
  if (kind === "pendant")
    return AutoMovieArchetypePendantLamp.part({ ...params, ...finish("shade") });
  if (kind === "tableLamp" || kind === "floorLamp")
    return AutoMovieArchetypeStandingLamp.part({ ...params, kind, ...finish("shade") });
  return AutoMovieArchetypeLantern.part({ ...params, ...finish("tin") });
}
