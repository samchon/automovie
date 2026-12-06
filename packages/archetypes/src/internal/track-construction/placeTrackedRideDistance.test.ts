import type { IAutoMovieTrackPath, IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeTrackedRideDistance } from "./placeTrackedRideDistance";

function frame(): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
}

const LOOP: IAutoMovieTrackPath.IPrepared = { stations: [0, 10], length: 10, closed: true, frame };

test("folds a closed path's end onto its start", (): void => {
  assert.equal(placeTrackedRideDistance(LOOP, 10), 0);
  assert.equal(placeTrackedRideDistance(LOOP, 4), 4);
});

test("keeps an open path's end distinct from its start", (): void => {
  assert.equal(placeTrackedRideDistance({ ...LOOP, closed: false }, 10), 10);
});
