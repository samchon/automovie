import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { layKeys } from "../handheld-electronics/layKeys";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { keyboardDeck } from "./keyboardDeck";

/** A desktop keyboard whose caps all go down by themselves. */
export function declareDesktopKeyboardPart(
  params: AutoMovieArchetypeDesktopKeyboard.IPartParams &
    Required<Pick<AutoMovieArchetypeDesktopKeyboard.IPartParams, "margin" | "blocks">>,
  models: typeof AutoMovieArchetypeDesktopKeyboard.MODELS,
  build: AutoMovieArchetypeDesktopKeyboard.IBuild,
): IAutoMoviePartAssembly {
  // A maker's keyboard weighs the same however its author lays the keys on it.
  const { size, kg } = ownSizes(
    models[params.model ?? "numericKeypad"] as Readonly<
      Record<"width" | "depth" | "height" | "mass", number>
    >,
    params,
  );
  return declareObjectPart({
    kg,
    ...keyboardDeck({ ...size, margin: params.margin }, build, layKeys(params.blocks)),
  });
}
