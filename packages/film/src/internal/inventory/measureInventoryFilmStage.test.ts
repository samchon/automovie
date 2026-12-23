import { AutoMovieGeometryFilmGlareKernels } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRenderAnalysisGap,
  IAutoMovieRenderFilm,
  IAutoMovieRenderTargetSettings,
} from "@automovie/interface";

import type { IFilmStageResult } from "./IFilmStageResult";
import { measureInventoryFilmStage } from "./measureInventoryFilmStage";

const KERNELS = AutoMovieGeometryFilmGlareKernels;

const SETTINGS: IAutoMovieRenderTargetSettings = {
  width: 1280,
  height: 720,
  pixelRatio: 2,
  shadowType: "pcf",
  toneMapping: "none",
  exposure: 1,
};

/** Price `film` over ten opaque draws of a hundred triangles and one caster. */
function measure(
  film: IAutoMovieRenderFilm,
  settings?: IAutoMovieRenderTargetSettings,
): IFilmStageResult & {
  rows: unknown[][];
  gaps: string[];
} {
  const rows: unknown[][] = [];
  const gaps: IAutoMovieRenderAnalysisGap[] = [];
  const result = measureInventoryFilmStage({
    subject: {
      scene: { id: "s", name: null, nodes: [], lights: [], cameras: [] },
      models: [],
      film,
    },
    settings,
    // Ten draws and 100 triangles plus one shadow view and two filter draws.
    drawCalls: 22,
    triangles: 202,
    add: (...row: unknown[]): void => void rows.push(row),
    gaps,
  });
  return { ...result, rows, gaps: gaps.map(({ metric }) => metric) };
}

describe("measureInventoryFilmStage", (): void => {
  test("prices a film without glare at the linear frame and its depth", (): void => {
    const film = measure({ optics: { ev100: 0, toneMapping: "agx" } }, SETTINGS);
    // 2560 x 1440 pixels of 8 colour and 4 depth bytes.
    assert.deepEqual(
      [film.targets, film.bytes, film.drawCalls, film.triangles, film.gaps],
      [2, 44_236_800, 1, 2, []],
    );
  });

  test("adds the glare pyramid, kernel pairs and sum with their quads once a second glares", (): void => {
    const film = measure(
      { optics: { ev100: 0, toneMapping: "agx", glare: { strength: 0.1, kernels: KERNELS } } },
      SETTINGS,
    );
    // Levels 0, 2 and 5: five pyramid targets of 9,820,800 bytes, three pairs
    // of 62,726,400 and the sum of 2560 x 1440 pixels of 8 bytes. The sum takes
    // one quad per kernel.
    assert.deepEqual(
      [film.targets, film.bytes, film.drawCalls, film.triangles],
      [14, 44_236_800 + 9_820_800 + 62_726_400 + 29_491_200, 15, 30],
    );
    // One narrow kernel at level 0 needs no pyramid.
    assert.equal(
      measure(
        {
          optics: {
            ev100: 0,
            toneMapping: "agx",
            glare: { strength: 1, kernels: [{ deviation: 0.001, weight: 5 }] },
          },
        },
        SETTINGS,
      ).drawCalls,
      4,
    );
    assert.deepEqual(
      measure(
        { optics: { ev100: 0, toneMapping: "agx", glare: { strength: 0, kernels: KERNELS } } },
        SETTINGS,
      ).bytes,
      44_236_800,
    );
  });

  test("draws the scene and its shadow map again for every further sample", (): void => {
    const film = measure(
      { optics: { ev100: 0, toneMapping: "agx", samples: 4 } },
      SETTINGS,
    );
    // One scene pass is 10 + 10 + 2 draws of 100 + 100 + 2 triangles.
    assert.deepEqual(film.rows.slice(-4), [
      ["render-pass:film-samples", "film.optics.samples", "textures", 2, "runtime"],
      ["render-pass:film-samples", "film.optics.samples", "textureBytes", 2 * 2560 * 1440 * 16, "runtime"],
      ["render-pass:film-samples", "film.optics.samples", "drawCalls", 3 * 22 + 5, "pass"],
      ["render-pass:film-samples", "film.optics.samples", "triangles", 3 * 202 + 10, "pass"],
    ]);
  });

  test("leaves the totals an unknown raster decides unanswered", (): void => {
    const plain = measure({ optics: { ev100: 0, toneMapping: "agx" } });
    assert.deepEqual(
      [plain.targets, plain.bytes, plain.drawCalls, plain.triangles, plain.gaps],
      [null, null, 1, 2, ["textures", "textureBytes"]],
    );
    const glaring = measure({
      optics: { ev100: 0, toneMapping: "agx", glare: { strength: 0.2, kernels: KERNELS } },
    });
    assert.deepEqual([glaring.drawCalls, glaring.triangles], [null, null]);
    assert.deepEqual(glaring.gaps, [
      "textures",
      "textureBytes",
      "drawCalls",
      "triangles",
    ]);
  });
});
