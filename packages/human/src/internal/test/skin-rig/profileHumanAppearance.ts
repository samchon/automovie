/**
 * Tell where the time of one adult's appearance goes, from a bound skin in the store of the captures.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/profileHumanAppearance.ts <digest> <adult> <part>`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`, and the
 * adult one of the cast whose appearance the skin wears. The part is `paint`, `hair`, `browPair` or `lashPair`, or
 * `skin`, which only tells whose skin it is. No picture is drawn.
 */
import type { IAutoMovieHumanParameters, IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { prepareHumanAppearanceModel } from "../../appearance-model/prepareHumanAppearanceModel";
import { prepareHumanTexturedSkin } from "../../skin-appearance/prepareHumanTexturedSkin";
import { readHumanInspectionSkin } from "./readHumanInspectionSkin";
import { tellHumanProfile } from "./tellHumanProfile";

function main([digest, name, part]: readonly string[]): void {
  const { appearance, pigmentation, head }: IAutoMovieHumanParameters = HUMAN_CAST[name!]!.parameters;
  const timed = <Result>(title: string, work: () => Result): Result => {
    const start: number = performance.now();
    const result: Result = work();
    console.log(`${title} ${((performance.now() - start) / 1000).toFixed(2)} s`);
    return result;
  };
  const skin: IAutoMovieHumanPreparedSkin = timed("read back", () => readHumanInspectionSkin(digest!));
  console.log(`${skin.revision}, ${skin.bodyMesh.positions.length / 3} vertices`);
  if (part === "paint")
    tellHumanProfile(() => timed("paint", () => prepareHumanTexturedSkin(skin, { appearance, pigmentation, head })));
  else if (part === "hair" || part === "browPair" || part === "lashPair")
    tellHumanProfile(() => {
      const read: ReturnType<typeof prepareHumanAppearanceModel> = timed("lids and samplers", () => prepareHumanAppearanceModel(skin));
      const { model } = timed(part, () => read({ [part]: appearance?.[part] }));
      console.log(`${model.parts.length - skin.model.parts.length} parts`);
    });
}

main(process.argv.slice(2));
