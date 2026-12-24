import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("Where a frame is", (): void => {
  const place = (declared: IAutoMovieStaging, frames: (find: (site: string) => IAutoMovieResolvedFrame) => readonly IAutoMovieResolvedFrame[]): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const links = staging.bodies.map((body, index) => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: body.rig, want: {},
      pose: {
        body: index, root: declared.bodies[index]?.start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        values: Float64Array.from(body.rig.coordinates, (one) => one.rest), velocity: null, rates: null,
      },
    })));
    const find = (site: string): IAutoMovieResolvedFrame => {
      const number: number = staging.bodies[1]?.rig.sites.findIndex((one) => one.id === site) ?? -1;
      const on = staging.bodies[1]?.rig.rig.sites?.find((one) => one.id === site)?.on;
      assert.ok(on?.type === "link");
      return { type: "fixed", body: 1, link: staging.bodies[1]?.rig.sites[number]?.link ?? -1, site: number, transform: on.frame };
    };
    return AutoMovieKinematicsFrameReading.place({ bodies: staging.bodies, relations: [], loose: [], frames: frames(find), links, bases: null, kept: [], tolerance: staging.staging.tolerance.distance });
  };

  test("a frame between two sites lies in their middle, on any rig", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, one: string, two: string])[] = [
      [PERSON_LIFTS_STAGING, "left-sole", "right-sole"], [HORSE_TROTS_STAGING, "fore-left-hoof", "hind-right-hoof"], [EXCAVATOR_DIGS_STAGING, "track-left", "track-right"],
    ];
    for (const [declared, one, two] of cases) {
      const [first, second, middle] = acceptStaged(place(declared, (find) => {
        const of = [find(one), find(two)];
        return [...of, { type: "derived", of, bodies: new Int32Array(), statements: new Int32Array(), moment: -1, rule: { type: "between", members: [one, two].map((frame) => ({ frame: { type: "body", body: "x", frame }, weight: 1 })) } }];
      }));
      assert.ok(first && second && middle);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(middle.at.position[axis] - (first.at.position[axis] + second.at.position[axis]) / 2) < 1e-9);
      assert.equal(middle.velocity, null);
    }
  });
});
