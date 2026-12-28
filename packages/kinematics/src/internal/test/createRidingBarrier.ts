import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";

import { createBarrierStaging } from "./createBarrierStaging";
import { createCartRig } from "./trial/createCartRig";
import { atMoment } from "./trial/atMoment";
import { momentAt } from "./trial/momentAt";
import { onBody } from "./trial/onBody";
import { placeBody } from "./trial/placeBody";
import { spanOf } from "./trial/spanOf";
import { TRIAL_ORIGIN } from "./trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "./trial/TRIAL_WORLD";

/**
 * A `sledge` slides 2 m along X in 2 s and bears a `barrier`, and a `cart` stands alone.
 *
 * The bases hold every joint at 0 degrees. At 1 s a wish lifts the barrier to 30 degrees, and
 * another one steers the cart to 20 degrees. `demand` makes a demand of the one of the cart.
 */
export function createRidingBarrier({ demand = false }: { readonly demand?: boolean } = {}): IAutoMovieStaging {
  const [ball, barrier] = createBarrierStaging().bodies.map(({ rig }) => rig);
  if (ball?.type !== "rig" || barrier?.type !== "rig") throw new Error("The barrier states its rigs in place.");
  const turns = (body: string, of: string, axis: string, value: number, required: boolean): readonly IAutoMovieStagingStatement[] => [
    {
      type: "base", id: `${body}-rests`, body, during: spanOf(atMoment("start"), atMoment("stop")), pace: { type: "eased" },
      keys: ["start", "stop"].map((at) => ({ at: atMoment(at), values: [{ of, axis, value: 0 }] })),
    },
    {
      type: "goal", id: `${body}-turns`, required, when: { type: "moment", at: atMoment("half") },
      aim: { type: "measure", measure: { type: "coordinate", coordinate: { body, of, axis } }, within: { least: value, most: value } },
    },
  ];
  return {
    type: "staging", id: "riding", end: atMoment("stop"),
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    bodies: [
      placeBody("sledge", { ...ball, id: "sledge" }, {}, true),
      placeBody("barrier", barrier, { in: onBody("sledge") }, true),
      placeBody("cart", createCartRig("cart", [{ id: "front", steers: true }, { id: "rear" }]), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 6 } } }, true),
    ],
    statements: [
      momentAt("start", 0), momentAt("half", 1), momentAt("stop", 2),
      {
        type: "path", id: "slides", during: spanOf(atMoment("start"), atMoment("stop")), pace: { type: "eased" },
        course: { type: "points", frame: onBody("sledge"), in: TRIAL_WORLD, points: [{ place: { x: 2, y: 0, z: 0 } }], attitude: { type: "free" } },
      },
      ...turns("barrier", "hinge", "lift", 30, false),
      ...turns("cart", "frontFork", "turn", 20, demand),
    ],
  };
}
