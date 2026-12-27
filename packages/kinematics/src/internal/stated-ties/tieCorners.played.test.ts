import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { playSteps } from "../leg-solving/playSteps";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

/** A bar that slides along Z out of a mount. */
const SLIDE: IAutoMovieRig = {
  type: "rig", id: "slide",
  links: [{ id: "mount", mass: null, solids: [] }, { id: "bar", mass: null, solids: [] }],
  joints: [{
    id: "guide", parent: "mount", child: "bar", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "reach", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 1 }, rest: 0, acceleration: 3 }] },
  }],
};

test("a slide keeps its way over the corner at which it takes a light thing along", (): void => {
  /** Where the slide and the thing stand at each tenth of a second. */
  const play = (pushes: readonly IAutoMovieStagingStatement[]): readonly (readonly [slide: number, thing: number])[] => {
    const timed = timeStaging({
      // Nothing pulls at the thing, so its rail needs no strength to bear it.
      ...TRIAL_SETTING, gravity: { x: 0, y: 0, z: 0 }, id: "pushes", end: atMoment("end"),
      bodies: [
        placeBody("slide", SLIDE, {}, true),
        placeBody("thing", createBlockRig({ id: "thing", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, sites: [] }), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0.2 } } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        goalOnValue({ id: "drives", at: atMoment("end"), body: "slide", of: "guide", axis: "reach", value: 0.4, spread: 0 }),
        ...pushes,
      ],
    });
    const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played");
    assert.deepEqual(played.checked.violations, []);
    return Array.from({ length: 11 }, (_, tenth) => {
      const { bodies } = acceptStaged(readPose({ passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [0, 1], second: tenth / 10, side: "left" }));
      return [bodies[0]!.values[0]!, bodies[1]!.root.position.z];
    });
  };
  const during = spanOf(atMoment("begin"), atMoment("end"));
  const alone = play([]);
  const pushing = play([
    { type: "relation", id: "rail", during, a: TRIAL_WORLD, b: onBody("thing"), meet: "frames", hold: { z: { type: "open" } } },
    {
      type: "coupling", id: "takes", during,
      // The bar meets the thing 0.1 m on its way.
      tie: {
        type: "table", leader: { type: "coordinate", coordinate: { body: "slide", of: "guide" } }, follower: { type: "direction", relation: "rail", direction: "z" },
        rows: [{ leader: 0, follower: 0.2 }, { leader: 0.1, follower: 0.2 }, { leader: 1, follower: 1.1 }],
      },
    },
  ]);
  for (const [tenth, [slide, thing]] of pushing.entries()) {
    near(slide, alone[tenth]![0], TRIAL_SETTING.tolerance.distance, `the slide after ${tenth} tenths`);
    near(thing, 0.1 + Math.max(0.1, slide), TRIAL_SETTING.tolerance.distance, `the thing after ${tenth} tenths`);
  }
});
