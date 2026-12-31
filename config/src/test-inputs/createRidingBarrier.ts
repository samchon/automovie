import { atMoment } from "./atMoment.ts";
import { barrierBodies } from "./barrierBodies.ts";
import { createCartRig } from "./createCartRig.ts";
import { identityRotation } from "./identityRotation.ts";
import { momentAt } from "./momentAt.ts";
import { onBody } from "./onBody.ts";
import { placeBody } from "./placeBody.ts";
import { spanOf } from "./spanOf.ts";
import { world } from "./world.ts";

/**
 * A `sledge` slides 2 m along X in 2 s and bears a `barrier`, and a `cart` stands alone.
 *
 * The bases hold every joint at 0 degrees. At 1 s a wish lifts the barrier to 30 degrees, and
 * another one steers the cart to 20 degrees. `demand` makes a demand of the one of the cart.
 */
export function createRidingBarrier({ demand = false }: { readonly demand?: boolean } = {}) {
  const [{ rig: ball }, { rig: barrier }] = barrierBodies();
  const turns = (body: string, of: string, axis: string, value: number, required: boolean) => [
    {
      type: "base" as const, id: `${body}-rests`, body, during: spanOf(atMoment("start"), atMoment("stop")), pace: { type: "eased" as const },
      keys: ["start", "stop"].map((at) => ({ at: atMoment(at), values: [{ of, axis, value: 0 }] })),
    },
    {
      type: "goal" as const, id: `${body}-turns`, required, when: { type: "moment" as const, at: atMoment("half") },
      aim: { type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body, of, axis } }, within: { least: value, most: value } },
    },
  ];
  return {
    type: "staging" as const, id: "riding", end: atMoment("stop"),
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    bodies: [
      placeBody("sledge", { ...ball, id: "sledge" }, {}, true),
      placeBody("barrier", barrier, { in: onBody("sledge") }, true),
      placeBody("cart", createCartRig("cart", [{ id: "front", steers: true }, { id: "rear" }]), { place: { rotation: identityRotation(), position: { x: 0, y: 0, z: 6 } } }, true),
    ],
    statements: [
      momentAt("start", 0), momentAt("half", 1), momentAt("stop", 2),
      {
        type: "path" as const, id: "slides", during: spanOf(atMoment("start"), atMoment("stop")), pace: { type: "eased" as const },
        course: { type: "points" as const, frame: onBody("sledge"), in: world(), points: [{ place: { x: 2, y: 0, z: 0 } }], attitude: { type: "free" as const } },
      },
      ...turns("barrier", "hinge", "lift", 30, false),
      ...turns("cart", "frontFork", "turn", 20, demand),
    ],
  };
}
