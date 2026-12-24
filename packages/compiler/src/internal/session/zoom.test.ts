import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmView,
  IAutoMovieFrameOffset,
  IAutoMovieShot,
  IAutoMovieTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { shot } from "../test/shot";
import type { ISession } from "./ISession";
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

const ZOOM: IAutoMovieTrack = {
  channel: { kind: "pointer", pointer: "/lens/focalLength", valueType: "scalar" },
  times: [0, 2], values: [35, 85], interpolation: "linear",
};

function views(
  change: Partial<IAutoMovieShot>,
  seconds: readonly number[],
): IAutoMovieFilmView[] {
  const session: ISession = createSession({}, productionServices);
  try {
    const drawn: ReturnType<IAutoMovieCompilerFilm["display"]> =
      session.open("").film.display({ ...shot("zoom"), adjustments: [ZOOM], ...change });
    assert.ok(drawn.success);
    return seconds.map((second): IAutoMovieFilmView => {
      const read: ReturnType<typeof drawn.value.read> = drawn.value.read(second);
      assert.ok(read.success);
      return read.value;
    });
  } finally {
    session.database.close();
  }
}

test("a fixed camera zooms: its window narrows as the lens gets longer", (): void => {
  const [wide, middle] = views({}, [0, 1]);
  assert.equal(middle!.lens.focalLength, 60);
  // A sensor of 36 mm behind 60 mm sees 0.3 m to each side at a metre.
  assert.ok(Math.abs(middle!.projection.right / middle!.projection.near - 0.3) < 1e-12);
  assert.deepEqual(middle!.camera, wide!.camera);
  assert.ok(Math.abs(middle!.pupilDiameter / wide!.pupilDiameter - 60 / 35) < 1e-12);
});

function mark(y: number): IAutoMovieFrameOffset {
  return { type: "offset", from: { type: "world" }, by: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

test("a camera that keeps a region at its size travels back as the lens gets longer", (): void => {
  const [wide, middle] = views({
    subjects: [{ id: "marks", frames: [mark(-0.1), mark(0.1)], hard: null, dead: null }],
    placement: {
      type: "single", region: "marks", point: { x: 0.5, y: 0.5 },
      bearing: { x: 0, y: 0, z: 1 }, top: 0.25, bottom: 0.75,
    },
  }, [0, 1]);
  // 0.2 m takes half of a sensor of 24 mm: at 35 mm from 0.2 / 12 x 35 m.
  assert.ok(Math.abs(wide!.camera.position.z - 7 / 12) < 1e-9);
  assert.ok(Math.abs(middle!.camera.position.z - 1) < 1e-9);
});
