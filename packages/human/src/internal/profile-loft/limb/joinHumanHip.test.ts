import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanOutlineSupport } from "../../test/skin-rig/readHumanOutlineSupport";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ...["luiza", "karim"].map((name) => [name, HUMAN_CAST[name]!.parameters] as const),
  ...(["averageWoman", "averageMan"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
];

/** As on the unjoined hip, compare ten millimetres on each side of a level with a bend of radius 30 mm. */
const SPAN: number = 10;
const EDGE: number = SPAN / 30;

interface ISection {
  readonly height: number;
  reach: number;
  point?: AutoMovieVector3Tuple;
}

/** The farthest point of each planar section lies on an edge. Visit each edge once, from the face where it goes up. */
function sections(positions: Float64Array, indices: Uint32Array, seat: number) {
  const low: number = seat - 9 * SPAN;
  const lines = [-90, -45, 0, 45, 90].map((degrees) => {
    const angle: number = degrees * Math.PI / 180;
    const cuts: ISection[] = Array.from({ length: 13 }, (_, i) => ({ height: low + SPAN * i, reach: -Infinity }));
    return { degrees, cuts, side: Math.abs(degrees) === 90 ? 0 : AutoMovieGeometryMath.cos(angle), front: AutoMovieGeometryMath.sin(angle) };
  });
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const from: number = positions[a + 1]!;
    const to: number = positions[b + 1]!;
    if (from >= to || to < low || from >= seat + 3 * SPAN) continue;
    for (let k: number = Math.max(0, Math.floor((from - low) / SPAN) + 1); k < 13; ++k) {
      const y: number = low + k * SPAN;
      if (y > to) break;
      const t: number = (y - from) / (to - from);
      const x: number = positions[a]! + t * (positions[b]! - positions[a]!);
      const z: number = positions[a + 2]! + t * (positions[b + 2]! - positions[a + 2]!);
      for (const { cuts, side, front } of lines) {
        const reach: number = x * side + z * front;
        const at: ISection = cuts[k]!;
        if (reach > at.reach) {
          at.reach = reach;
          at.point = [x, y, z];
        }
      }
    }
  }
  return lines;
}

test.each(PEOPLE)("the joined front of %s passes from the trunk to the thigh without a shelf", (_name: string, params: IAutoMovieHumanParameters): void => {
  const { body, sketches } = drawHumanTestBody(params, undefined, "leg");
  const node = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["trunk", "leg"]))!;
  const { tree, mirror } = composeHumanSkin(node, sketches);
  const { positions, indices } = AutoMovieGeometryLoftAssembly.mesh(tree, mirror);
  const lines = sections(positions, indices, body.buttockHeight);
  const found: string[] = [];
  for (const { degrees, cuts } of lines) {
    assert.ok(cuts.every((cut) => cut.point), `Missing section at ${degrees} degrees`);
    for (let i: number = 1; i + 1 < cuts.length; ++i) {
      const { reach, height } = cuts[i]!;
      const change: number = (cuts[i + 1]!.reach - 2 * reach + cuts[i - 1]!.reach) / SPAN;
      if (degrees === 90 && Math.abs(change) > EDGE) found.push(`${change} at ${height} mm`);
    }
  }
  if (!found.length) return;
  const read = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  const parts = { trunk: sketches.trunk!, leg: sketches.leg! };
  const evidence = lines.map(({ degrees, cuts }) => {
    const steps = cuts.map(({ height, reach, point }) => {
      const first = readHumanOutlineSupport(parts, height, degrees)[0]!;
      return `${height.toFixed(2)} ${first.owner} ${first.reach.toFixed(2)} ${reach.toFixed(2)} ${read(point!).toFixed(3)}`;
    });
    return `${degrees} degrees, height, leading part, raw and joined reach, signed residual in mm:\n${steps.join("\n")}`;
  });
  assert.fail([...found, ...evidence].join("\n"));
});
