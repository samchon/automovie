import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

/** A cart on a rail along X with the point `tip`, whose rest is where the rail begins. */
const createRail = (id: string): IAutoMovieRig => ({
  type: "rig", id,
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{ id: "rail", mass: null, solids: [] }, { id: "cart", mass: null, solids: [] }],
  joints: [{
    id: "slide", parent: "rail", child: "cart", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -3, most: 3 }, rest: 0 }] },
  }],
  sites: [{ id: "tip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "cart", frame: TRIAL_ORIGIN } }],
});

/** One cart leads the other one, and a wish moves the leader at 1 s. */
const LED: readonly IAutoMovieStagingStatement[] = [
  { ...meetAt("holds", spanOf(atMoment("takes"), atMoment("end")), onBody("one", "tip"), onBody("other", "tip")), lead: 1 },
  goalOnValue({ id: "reaches", at: atMoment("comes"), body: "one", of: "slide", axis: "along", value: 1, spread: 0 }),
];

/** Both carts hold a block, which lies on a still place 1 m further on from 1 s on. */
const SET_DOWN: readonly IAutoMovieStagingStatement[] = [
  ...["one", "other"].map((id): IAutoMovieStagingStatement => ({
    ...meetAt(`${id}-holds`, spanOf(atMoment("takes"), atMoment("end")), onBody("block"), onBody(id, "tip"), {
      hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    }),
  })),
  {
    type: "relation", id: "lies", during: spanOf(atMoment("comes"), atMoment("end")), meet: "frames",
    a: offsetFrom(onBody("place"), { x: 1, y: 0, z: 0 }), b: onBody("block"), begin: { over: 0, approach: { from: atMoment("takes") } },
  },
];

test.each<readonly [string, readonly IAutoMovieStagingStatement[], readonly number[]]>([
  ["what is held by a leader comes to the wish of it", LED, [0, 1]],
  ["what holds a thing comes along to the place that takes it", SET_DOWN, [0, 1]],
])("%s within the target", (_name, statements, followers): void => {
  const still = createBlockRig({ id: "still", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
  const block = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  withTimed({
    ...TRIAL_SETTING, id: "follows", gravity: { x: 0, y: 0, z: 0 }, end: atMoment("end"),
    bodies: [placeBody("one", createRail("one"), {}, true), placeBody("other", createRail("other"), {}, true), placeBody("block", block), placeBody("place", still, {}, true)],
    statements: [momentAt("begin", 0), momentAt("takes", 0.4), momentAt("comes", 1), momentAt("end", 2), ...statements],
  }, (timed): void => {
    const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    const targets = [...timed.steps.keys()].flatMap((step) => leadTargets(timed, acceptStaged(firstWay(timed, base, step)), step).targets);
    const facts: string = JSON.stringify(targets.map(({ second, laid, knot }) => [second, laid.map((one) => [one.body, one.root, ...one.coordinates]), knot.pose.bodies.map(({ values }) => [...values])]));
    const there = targets.filter(({ second }) => second === 1);
    for (const body of followers) {
      const own = there.find(({ laid }) => laid.some((one) => one.body === body && one.coordinates.includes(0)));
      assert.ok(own !== undefined, `cart ${body} has no target: ${facts}`);
      near(own.knot.pose.bodies.find((one) => one.body === body)!.values[0]!, 1, TRIAL_SETTING.tolerance.distance, `cart ${body}: ${facts}`);
    }
  });
});
