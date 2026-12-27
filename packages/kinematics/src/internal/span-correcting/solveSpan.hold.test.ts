import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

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

test("two carts that meet at a goal still stand there when they part", (): void => {
  const { movement, detail } = playRounds({
    ...TRIAL_SETTING, id: "meets", end: atMoment("end"),
    bodies: ["one", "other"].map((id) => placeBody(id, createRail(id), {}, true)),
    statements: [
      // Their base stands at the begin of the rail, so only a correction leads them to the goal and back.
      ...["one", "other"].map((body): IAutoMovieStagingStatement => ({
        type: "base", id: `${body}-stands`, body, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "keyed" },
        keys: [{ at: atMoment("begin"), values: [{ of: "slide", axis: "along", value: 0 }] }],
      })),
      momentAt("begin", 0), momentAt("meet", 1), momentAt("part", 1.2), momentAt("end", 3),
      goalOnValue({ id: "reaches", at: atMoment("meet"), body: "one", of: "slide", axis: "along", value: 1, spread: 0 }),
      meetAt("holds", spanOf(atMoment("meet"), atMoment("part")), onBody("one", "tip"), onBody("other", "tip")),
    ],
  });
  for (const body of [0, 1]) {
    const curve = movement.pieces.find((one) => one.body === body)!.coordinates[0]!;
    for (const second of [1, 1.05, 1.1, 1.15, 1.2])
      near(evaluateStagedCurve(curve, second)[0]!, 1, TRIAL_SETTING.tolerance.distance, `cart ${body} at ${second} s ${detail}`);
  }
});
