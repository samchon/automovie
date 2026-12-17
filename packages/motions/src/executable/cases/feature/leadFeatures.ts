import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanAnimalLeading } from "../../../templates/carrier/AutoMovieMotionHumanAnimalLeading";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A handler closes a hand on a dog's lead, keeps hold of it for the authored
 * time and lets it go; the grip only leads, it carries nothing, and a lead the
 * dog does not have is refused on the `on` axis.
 */
export function leadFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "lead-animal-hold",
      performers: [{ subject: "a", body: "m-average" }],
      props: [dog()],
      composition: lead({ on: "dog", hand: "right", duration: 2, transition: 0.5 }),
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "grip", action: "leadAnimal" },
            { type: "event", subject: "a", event: "release", action: "leadAnimal" },
          ],
        },
        {
          type: "meet",
          a: { type: "site", prop: "dog", site: "lead" },
          b: { type: "socket", subject: "a", socket: "gripRight" },
          during: {
            type: "between",
            from: { type: "event", subject: "a", event: "grip", action: "leadAnimal" },
            to: { type: "event", subject: "a", event: "release", action: "leadAnimal" },
          },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "dog",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "lead-animal-without-the-lead",
      performers: [{ subject: "a", body: "m-average" }],
      props: [dog()],
      composition: lead({ on: "dog", hand: "right", point: "absent", duration: 2, transition: 0.5 }),
      promises: [{ type: "refuse", axis: "affordance" }],
    },
  ];
}

/** Stand, then lead the dog by the right hand. */
function lead(
  params: Parameters<typeof AutoMovieMotionHumanAnimalLeading.leadAnimal>[0]["params"],
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "leadAnimal",
      template: AutoMovieMotionHumanAnimalLeading.leadAnimal,
      params,
    }).node;
}

/** A collared dog with a straight lead, beside the handler's right hand. */
function dog(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "dog",
    requireArchetypeFixture(
      AutoMovieArchetypeDog.create({
        mass: AutoMovieArchetypeDog.REFERENCE.mass,
        collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
      }),
    ),
    { at: { x: -0.75, y: 0, z: 0.05 }, yaw: 0 },
  );
}
