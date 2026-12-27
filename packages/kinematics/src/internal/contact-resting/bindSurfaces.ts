import type { IPasses } from "../leg-solving/IPasses";

/**
 * Let whoever asks for the surfaces of one staging again have the same ones.
 *
 * What is asked for second by second would else look each solid up anew. Only the stage that was asked last
 * is kept, because the questions about one follow each other.
 */
export function bindSurfaces(
  { prepareSurfaces }: Pick<IPasses, "prepareSurfaces">,
): Pick<IPasses, "prepareSurfaces"> {
  let known: { readonly stage: object; readonly surfaced: object } | null = null;
  return {
    prepareSurfaces: <Stage extends Parameters<IPasses["prepareSurfaces"]>[0]>(
      stage: Stage,
    ): Stage => {
      if (known?.stage !== stage)
        known = { stage, surfaced: prepareSurfaces(stage) };
      // What was kept was made of this very stage, so it has its type.
      return known.surfaced as Stage;
    },
  };
}
