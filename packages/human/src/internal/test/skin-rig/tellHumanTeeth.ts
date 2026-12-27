/**
 * Print how long the meshes of the teeth of test faces take beside the gums and the tongue, in milliseconds.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanTeeth.ts`
 * from packages/human.
 */
import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { buildHumanMouthPieces } from "../../head/mouth-construction/buildHumanMouthPieces";
import { HUMAN_TEST_FACES } from "./HUMAN_TEST_FACES";

/** Accuracy of the drawn skin, metres. */
const ACCURACY: number = 1e-4;

function timeOf(mouth: IAutoMovieHumanOralAnatomy): number {
  const times: number[] = [0, 1, 2].map(() => {
    const start: number = performance.now();
    buildHumanMouthPieces(mouth, ACCURACY);
    return performance.now() - start;
  });
  return times.sort((a, b) => a - b)[1]!;
}

for (const [name, { mouth }] of Object.entries(HUMAN_TEST_FACES)) {
  const present: IAutoMovieHumanOralAnatomy["teeth"] = mouth.teeth.filter(({ crown }) => !crown.missing);
  const bare: IAutoMovieHumanOralAnatomy["teeth"] = mouth.teeth.map((tooth) => ({ ...tooth, crown: { ...tooth.crown, missing: true } }));
  console.log(`${name}: ${present.length} teeth, all pieces ${timeOf(mouth).toFixed(0)}, without the crowns ${timeOf({ ...mouth, teeth: bare }).toFixed(0)}`);
}
