import {
  AutoMovieEngineConstruction,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1ConstructionFrom } from "./humanF1ConstructionFrom";
import { humanF1EyePieces } from "./humanF1EyePieces";

test("each orbital pocket admits its own closed globe", () => {
  const placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble();
  const joins: IAutoMovieConstructionRealization.IRealization["joins"] =
    orbits(placed);
  assert.deepEqual(
    joins.map(({ name }) => name),
    ["cut.eye.pocket", "cut.eye.pocket.mirror"],
  );

  const eyes: IAutoMovieHumanF1.IPiece[] = humanF1EyePieces(placed, joins);
  assert.deepEqual(
    eyes.map(({ name }) => name),
    ["eye.globe", "eye.globe.mirror"],
  );
  for (const eye of eyes) {
    assert.deepEqual(eye.diagnostics, [], eye.name);
    // A globe is one sphere: genus zero with no open boundary.
    const solids = AutoMovieEngineGeometry.measureMeshPieces({
      positions: eye.positions,
      indices: eye.indices,
      normals: null,
      uvs: null,
      skin: null,
    });
    assert.deepEqual(
      solids.map(({ genus, boundaryLoops }) => [genus, boundaryLoops]),
      [[0, 0]],
      eye.name,
    );
  }

  // Dropping one pocket drops only that side's globe.
  for (const [missing, kept] of [
    ["cut.eye.pocket", "eye.globe.mirror"],
    ["cut.eye.pocket.mirror", "eye.globe"],
  ] as const)
    assert.deepEqual(
      humanF1EyePieces(
        placed,
        joins.filter(({ name }) => name !== missing),
      ).map(({ name }) => name),
      [kept],
    );
});

/**
 * Realize only the eye cuts of the declared skin on the bare trunk, so the
 * fissures and pockets are trimmed without tessellating the whole body.
 */
function orbits(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieConstructionRealization.IRealization["joins"] {
  const declared: IAutoMovieHumanF1.IConstruction = humanF1ConstructionFrom(
    placed,
  );
  // The eye cuts are the outermost joins of the declared tree.
  const cuts: IAutoMovieConstructionJoin[] = [];
  for (
    let node: IAutoMovieConstructionNode = declared.root;
    node.type === "join" && node.name.startsWith("cut.eye.");
    node = node.host
  )
    cuts.unshift(node);
  const trunk: string = placed.body.trunk.name;
  const root: IAutoMovieConstructionNode = cuts.reduce(
    (host: IAutoMovieConstructionNode, cut) => ({ ...cut, host }),
    { type: "source", name: trunk, source: trunk },
  );
  const orbit: IAutoMovieConstructionRealization.IWithoutSkin =
    AutoMovieEngineConstruction.realize(
      { name: "f1.orbits", root },
      { chord: 0.001, skin: false, sources: declared.sources },
    );
  assert.deepEqual(orbit.diagnostics, []);
  return orbit.joins;
}
