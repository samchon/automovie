import assert from "node:assert/strict";

import type {
  IAutoMovieHumanTrunkAssembly,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";
import { test } from "vitest";

import { humanTrunkAssemblyControls } from "../trunk-assembly/humanTrunkAssemblyControls";
import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_GUIDES_ORDER } from "../trunk-guides/HUMAN_TRUNK_GUIDES_ORDER";
import { HUMAN_TRUNK_GUIDES_SECTORS } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SECTORS";
import { humanTrunkGuidesJet } from "../trunk-guides/humanTrunkGuidesJet";
import { humanTrunkGuidesSector } from "../trunk-guides/humanTrunkGuidesSector";
import { HUMAN_TRUNK_RING_WEIGHTS } from "./HUMAN_TRUNK_RING_WEIGHTS";
import { humanTrunkRingControls } from "./humanTrunkRingControls";
import { humanTrunkRingSpeeds } from "./humanTrunkRingSpeeds";

test("fixed ring knots preserve both phase directions and prepare each endpoint once", (): void => {
  for (const width of [123, 165]) {
    const section: IAutoMovieHumanTrunkSection = {
      y: 200, width, middle: -10, front: 115, back: -87,
      squareFront: 2.8, squareBack: 2.3, anterior: 0.88, posterior: 0.83,
      foldFront: (z: number) => [z * z / 1024, z / 512, 1 / 512],
      foldBack: (z: number) => [z / 128, 1 / 128, 0],
    };
    const speeds: number[] = humanTrunkRingSpeeds(section);
    const guides: IAutoMovieHumanTrunkAssembly.IGuide[] = HUMAN_TRUNK_GUIDES_ORDER.map(
      (guide, i) => ({
        knot: HUMAN_TRUNK_GUIDES_KNOT[guide], jet: humanTrunkGuidesJet(guide, section), speed: speeds[i]!,
      }),
    );
    const continuous: IAutoMovieHumanTrunkAssembly.Sector[] = HUMAN_TRUNK_GUIDES_SECTORS.map(
      (sector, i) => humanTrunkGuidesSector(sector, section, [speeds[i]!, speeds[i + 1]!]),
    );
    const expected: number[] = humanTrunkAssemblyControls(guides, continuous);
    const actual: number[] = humanTrunkRingControls(section);
    assert.equal(actual.length, expected.length);
    for (let k: number = 0; k < actual.length; ++k)
      assert.equal(actual[k], expected[k], `control ${k} at width ${width}`);

    let reads: number = 0;
    const prepared: IAutoMovieHumanTrunkAssembly.Sector[] = HUMAN_TRUNK_GUIDES_SECTORS.map(
      (sector, i) => {
        const ends: [number, number] = [speeds[i]!, speeds[i + 1]!];
        for (const j of [0, 1])
          Object.defineProperty(ends, j, {
            get(): number {
              ++reads;
              return speeds[i + j]!;
            },
          });
        return humanTrunkGuidesSector(sector, section, ends, HUMAN_TRUNK_RING_WEIGHTS[i]);
      },
    );
    humanTrunkAssemblyControls(guides, prepared);
    assert.equal(reads, 2 * HUMAN_TRUNK_GUIDES_SECTORS.length);
  }
});
