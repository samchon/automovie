import type { IAutoMovieDirections, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { departureOf } from "../flight-timing/departureOf";
import { findTargets } from "../target-solving/findTargets";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { countRootReads } from "../test/trial/countRootReads";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { holdsPlace } from "./holdsPlace";

const OPEN_TURNS: IAutoMovieDirections = {
  turnX: { type: "open" },
  turnY: { type: "open" },
  turnZ: { type: "open" },
};

const ARM_RIG: IAutoMovieRig = {
  type: "rig",
  id: "arm",
  links: [
    { id: "base", mass: null, solids: [] },
    { id: "tip", mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } }, solids: [] },
  ],
  joints: [
    {
      id: "lift",
      parent: "base",
      child: "tip",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }],
      },
    },
  ],
  sites: [{ id: "end", surface: { type: "point" }, on: { type: "link", id: "tip", frame: TRIAL_ORIGIN } }],
};

const BALL_RIG: IAutoMovieRig = createBlockRig({
  id: "ball",
  half: { x: 0.03, y: 0.03, z: 0.03 },
  mass: 0.1,
  sites: [{ id: "bottom", frame: { position: { x: 0, y: -0.03, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
});

describe("Open-rotation translational holds", (): void => {
  test("holdsPlace accepts 3-translation frame holds with open turns and rejects open translation or surface holds", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "holds-place",
      end: atMoment("end"),
      bodies: [placeBody("arm", ARM_RIG, {}, true), placeBody("ball", BALL_RIG)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "relation" as const,
          id: "openTurns",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("arm", "end"),
          b: onBody("ball", "bottom"),
          hold: OPEN_TURNS,
        },
        {
          type: "relation" as const,
          id: "slides",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("arm", "end"),
          b: onBody("ball", "bottom"),
          hold: { ...OPEN_TURNS, x: { type: "open" as const } },
        },
        {
          type: "relation" as const,
          id: "rolls",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "surfaces" as const,
          a: onBody("arm", "end"),
          b: onBody("ball", "bottom"),
          hold: OPEN_TURNS,
        },
      ],
    };
    withTimed(staging, (timed) => {
      assert.equal(holdsPlace(timed.staging, 1, 2), true);
      assert.equal(holdsPlace(timed.staging, 1, 3), false);
      assert.equal(holdsPlace(timed.staging, 1, 4), false);
    });
  });

  test("findTargets opens the bearer's joints when a goal moves a body held with open turns", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "open-turn-carry",
      end: atMoment("end"),
      bodies: [placeBody("arm", ARM_RIG, {}, true), placeBody("ball", BALL_RIG)],
      statements: [
        momentAt("begin", 0),
        momentAt("peak", 0.5),
        momentAt("end", 1),
        {
          type: "relation" as const,
          id: "grips",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("arm", "end"),
          b: onBody("ball", "bottom"),
          hold: OPEN_TURNS,
        },
        goalOnPlace("lifted", atMoment("peak"), onBody("ball", "bottom"), { x: 0, y: 0.4, z: 0 }),
      ],
    };
    withTimed(staging, (timed) => {
      const target = timed.steps
        .flatMap((_, step) => findTargets(timed, step))
        .find((one) => one.second === 0.5);
      assert.ok(target, "target at 0.5 s");
      assert.ok(
        target.open.some((one) => one.body === 0 && one.coordinates.includes(0)),
        "arm lift joint must open when ball has a goal under an open-turn grip",
      );
    });
  });

  test("departureOf computes the ballistic launch velocity to an open-turn catch relation", (): void => {
    const g: number = -TRIAL_SETTING.gravity.y;
    const staging = {
      ...TRIAL_SETTING,
      id: "juggle-catch",
      end: atMoment("end"),
      bodies: [
        placeBody("one", ARM_RIG, { place: { position: { x: 0.3, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
        placeBody("other", ARM_RIG, { place: { position: { x: -0.3, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
        placeBody("ball", BALL_RIG, { place: { position: { x: 0.3, y: 1.03, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("throw", 0.4),
        momentAt("catch", 0.7),
        momentAt("end", 1.0),
        {
          type: "relation" as const,
          id: "touch0",
          during: spanOf(atMoment("begin"), atMoment("throw")),
          meet: "frames" as const,
          a: onBody("one", "end"),
          b: onBody("ball", "bottom"),
          hold: OPEN_TURNS,
          lead: 1,
        },
        {
          type: "relation" as const,
          id: "touch1",
          during: spanOf(atMoment("catch"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("other", "end"),
          b: onBody("ball", "bottom"),
          hold: OPEN_TURNS,
          lead: 1,
          begin: { over: 0 },
        },
      ],
    };
    withTimed(staging, (timed) => {
      const life = { start: 0, end: 1 };
      const pieces = [
        { body: 0, interval: life, holder: -1, place: standCurve("place", [0.3, 1, 0], life), attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [null], still: new Float64Array(1) },
        { body: 1, interval: life, holder: -1, place: standCurve("place", [-0.3, 1, 0], life), attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [null], still: new Float64Array(1) },
        { body: 2, interval: life, holder: -1, place: standCurve("place", [0.3, 1.03, 0], life), attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0) },
      ];
      const touch0: number = timed.staging.statements.findIndex((one) => one.address.path[0] === "touch0");
      const { value: dep, reads, once } = countRootReads(timed, (input) => departureOf(input, pieces, 2, touch0, 0.4));
      assert.equal(dep.success, true);
      assert.ok(dep.value !== null, "departure velocity computed for open-turn catch");
      // 0.3 s flight from x = +0.3 to x = -0.3 at equal height: vx = -2.0 m/s, vy = 0.5 * g * 0.3.
      near(dep.value!.linear.x, -2.0, 0.01, "horizontal launch speed");
      near(dep.value!.linear.y, 0.5 * g * 0.3, 0.01, "vertical launch speed");
      assert.ok(once > 0);
      assert.equal(reads, once);
    });
  });
});
