import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../test/skin-rig/drawHumanTestBody";
import { HUMAN_SKIN_ASSEMBLY } from "./HUMAN_SKIN_ASSEMBLY";
import { keepHumanSkinParts } from "./keepHumanSkinParts";
import { HUMAN_TOE_FORMS } from "./limb/HUMAN_TOE_FORMS";
import { meshHumanSurface } from "./meshHumanSurface";

// Both diagonal choices on the individual lofts can be sound even when
// the assembled foot folds beside the second toe. Check the final triangles
// on both sides, after the change from sketch axes to model axes.
test.each([
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["oscar", HUMAN_CAST.oscar!.parameters],
] as const)("the joined feet of %s face outwards", (_name, parameters) => {
  const { sketches } = drawHumanTestBody(parameters, undefined, "leg");
  const toes = Object.keys(HUMAN_TOE_FORMS).flatMap((name) => [name, `${name}Nail`]);
  const parts = new Set(["leg", "foot", ...toes]);
  const pair = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, parts);
  assert.ok(pair && typeof pair !== "string" && pair.type === "pair");
  const mesh = meshHumanSurface(pair, sketches);
  const { indices, positions, normals, owners } = mesh;
  const read = (source: Float64Array, vertex: number): AutoMovieVector3Tuple => [
    source[3 * vertex]!, source[3 * vertex + 1]!, source[3 * vertex + 2]!,
  ];
  const seen = new Set<number>();
  const reversed = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    seen.add(owners[a]!).add(owners[b]!).add(owners[c]!);
    const p = read(positions, a);
    const area = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(read(positions, b), p), AutoMovieGeometrySolidVector.sub(read(positions, c), p));
    const out = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.add(read(normals, a), read(normals, b)), read(normals, c));
    if (!(AutoMovieGeometrySolidVector.dot(area, out) > 0))
      reversed.push({ face: i / 3, at: p, parts: [a, b, c].map((v) => mesh.parts[owners[v]!]) });
  }
  const used = new Set([...seen].map((i) => mesh.parts[i]));
  assert.ok(used.has("indextoe") && used.has("indextoe.right"));
  assert.deepEqual(reversed, []);
  assert.deepEqual(mesh.notes.filter(({ node }) => node === "skin"), []);
});
