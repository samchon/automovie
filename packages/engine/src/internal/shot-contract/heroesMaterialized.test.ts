import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationDesign,
  IAutoMovieSceneNode,
  IAutoMovieShotContractSubjectReader,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heroesMaterialized } from "./heroesMaterialized";

const transform = { translation: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const design = { model: "soldier" } as unknown as IAutoMovieFormationDesign;
const formation = { heroes: [{ actor: "h", transform }] } as unknown as IAutoMovieCompiledFormation;

function readerOf(node: object | undefined): IAutoMovieShotContractSubjectReader {
  return { node: (id: string) => (id === "h" ? (node as IAutoMovieSceneNode | undefined) : undefined) } as unknown as IAutoMovieShotContractSubjectReader;
}

describe("heroesMaterialized", (): void => {
  const model: string = "automovie:model:soldier";

  test("every hero is a node of the design's runtime model at its transform", (): void => {
    assert.equal(heroesMaterialized(readerOf({ transform, model }), design, formation), true);
    assert.equal(heroesMaterialized(readerOf(undefined), design, { heroes: [] } as unknown as IAutoMovieCompiledFormation), true);
  });

  test("a missing node, a moved, turned or scaled node or another model fails", (): void => {
    for (const node of [
      undefined,
      { transform: { ...transform, translation: { x: 1.1, y: 0, z: 2 } }, model },
      { transform: { ...transform, rotation: { x: 0, y: 1, z: 0, w: 0 } }, model },
      { transform: { ...transform, scale: { x: 2, y: 1, z: 1 } }, model },
      { transform, model: "automovie:model:archer" },
    ])
      assert.equal(heroesMaterialized(readerOf(node), design, formation), false);
  });
});
