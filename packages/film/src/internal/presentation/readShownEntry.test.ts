import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmView,
  IAutoMovieProductionReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import { filmFinding } from "../diagnostics/filmFinding";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";

type Picture = IAutoMovieProductionReader.IFrame["picture"];

/** Bodies that are told apart by the second of their sample. */
function staged(second: number): IAutoMovieFilmView.IStaged {
  return {
    motion: {
      type: "staged-motion", staging: "room", digest: "", interval: { start: 0, end: 1 },
      curves: [], orders: [], relations: [], events: [], instants: [], bodies: [],
    },
    sample: { second, side: "right", relations: new Int32Array(), bodies: [] },
  };
}

function layer(entryId: string, second: number): IAutoMovieFilmLayer {
  // Only the bodies of a view are read here.
  return { type: "play", entryId, view: { staged: staged(second) } as IAutoMovieFilmView };
}

function warning(reason: string): IFilmFinding {
  return { ...filmFinding("film.test", "edit", [], null, "", reason, ""), severity: "warning" };
}

/** Read the play `b` where a picture is shown, and the play alone is sampled at 9. */
function read(
  picture: Picture,
  warnings: readonly IFilmFinding[] = [],
  alone: ReturnType<IAutoMovieProductionReader["layerStaged"]> = { success: true, value: staged(9) },
) {
  const asked: unknown[] = [];
  const result = AutoMovieFilmPresentation.entry({
    production: {
      present: (second, side) => {
        asked.push([second, side]);
        return { success: true, value: { productionSecond: second, live: null, shown: null, picture }, warnings };
      },
      layerStaged: (entryId, second) => {
        asked.push([entryId, second]);
        return alone;
      },
    },
    entryId: "b",
    second: 2,
    side: "left",
  });
  return { result, asked };
}

test("reads a play from the picture that shows it, on either side of a blend and in a stack", (): void => {
  const pictures: readonly Picture[] = [
    layer("b", 1),
    { type: "blend", kind: "crossDissolve", outgoing: layer("a", 0), incoming: layer("b", 1), weights: [0.5, 0.5] },
    { type: "blend", kind: "crossDissolve", outgoing: layer("b", 1), incoming: layer("c", 0), weights: [0.5, 0.5] },
    { type: "stack", layers: [{ layer: layer("a", 0), weight: 0.5 }, { layer: layer("b", 1), weight: 0.5 }] },
  ];
  for (const picture of pictures) {
    const { result, asked } = read(picture, [warning("frame")]);
    assert.ok(result.success);
    assert.equal(result.value.sample.second, 1);
    assert.deepEqual(result.warnings?.map(({ reason }) => reason), ["frame"]);
    assert.deepEqual(asked, [[2, "left"]]);
  }
});

test("reads a play alone where the picture shows others, with the findings of the picture first", (): void => {
  const { result, asked } = read(layer("a", 0));
  assert.ok(result.success);
  assert.equal(result.value.sample.second, 9);
  assert.equal(result.warnings, undefined);
  assert.deepEqual(asked, [[2, "left"], ["b", 2]]);

  const refused = read(layer("a", 0), [warning("frame")], {
    success: false, value: null, errors: [warning("no play")], warnings: [warning("layer")],
  }).result;
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ reason }) => reason), ["no play"]);
  assert.deepEqual(refused.warnings?.map(({ reason }) => reason), ["frame", "layer"]);
});

test("propagates a presentation failure immediately without calling layerStaged", (): void => {
  let layerCalls: number = 0;
  const err = warning("out of range");
  const result = AutoMovieFilmPresentation.entry({
    production: {
      present: () => ({ success: false, value: null, errors: [err] }),
      layerStaged: () => {
        ++layerCalls;
        return { success: true, value: staged(9) };
      },
    },
    entryId: "b",
    second: 2,
    side: "right",
  });
  assert.ok(!result.success);
  assert.equal(layerCalls, 0);
  assert.deepEqual(result.errors, [err]);
});
