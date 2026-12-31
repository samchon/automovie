/**
 * Print how far the shared mesh of each crown lies off that tooth's own loft, and how far the mesh of the tooth alone does, both
 * in millimetres, with the share of the crown's height at which it is farthest.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanCrownFit.ts small middle large`
 * from packages/human.
 */
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanToothPlacement } from "@automovie/interface";

import { meshHumanCrowns } from "../../head/mouth-construction/meshHumanCrowns";
import { sketchHumanTooth } from "../../head/mouth-construction/sketchHumanTooth";
import { humanMouthAccuracy } from "../../head/mouth/humanMouthAccuracy";
import { HUMAN_TEST_FACES } from "./HUMAN_TEST_FACES";

const ACCURACY: number = humanMouthAccuracy(1e-4);

function tell(tooth: IAutoMovieHumanToothPlacement, positions: ArrayLike<number>): string {
  const sketch: AutoMovieGeometryLoftAssembly.INode = sketchHumanTooth(tooth, ACCURACY);
  if (sketch.type !== "part") return "-";
  const distance: (point: AutoMovieVector3Tuple) => number = AutoMovieGeometryLoftAssembly.prepareDistance(sketch.sketch);
  let far: number = 0;
  let share: number = 0;
  for (let i: number = 0; i < positions.length; i += 3) {
    const point: AutoMovieVector3Tuple = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
    const off: number = Math.abs(distance(point));
    if (off <= far) continue;
    far = off;
    share = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, tooth.neck), tooth.axis) / tooth.crown.height;
  }
  return `${far.toFixed(4)} at ${share.toFixed(2)}`;
}

console.log(`allowed ${(2 * ACCURACY).toFixed(4)}`);
for (const face of process.argv.slice(2) as (keyof typeof HUMAN_TEST_FACES)[]) {
  const teeth: readonly IAutoMovieHumanToothPlacement[] = HUMAN_TEST_FACES[face].mouth.teeth
    .filter(({ crown, side }) => side === "right" && !crown.missing && (crown.kind === "incisor" || crown.kind === "canine"));
  const shared: ReturnType<typeof meshHumanCrowns> = meshHumanCrowns(HUMAN_TEST_FACES[face].mouth.teeth, ACCURACY);
  for (const tooth of teeth) {
    const { width, depth, height, neck } = tooth.crown;
    console.log(`${face} ${tooth.name}: ${[width, depth, height].map((n) => n.toFixed(1)).join(" x ")}, neck ${(neck / width).toFixed(2)}, `
      + `shared ${tell(tooth, shared(tooth).positions)}, alone ${tell(tooth, meshHumanCrowns([tooth], ACCURACY)(tooth).positions)}`);
  }
}
