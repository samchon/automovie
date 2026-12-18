import { AutoMovieArchetypeScissors } from "@automovie/archetypes";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanUtensilTasks } from "../../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * Held scissors are opened by the thumb and closed again: the thumb ring
 * travels out and back while the wrist stays and the grip holds.
 */
export function utensilFeatures(): readonly IMotionFeatureCase[] {
  const event = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "snip",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const ring: IMotionFeaturePoint = {
    type: "site",
    prop: "scissors",
    site: "thumbRing",
  };
  return [
    {
      name: "utensil-snip",
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "scissors",
            requireArchetypeFixture(AutoMovieArchetypeScissors.create()),
            { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "fingerRing" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "snip",
        template: AutoMovieMotionHumanUtensilTasks.snip,
        params: {
          scissors: "scissors",
          side: "right",
          thumbRing: "thumbRing",
          openSeconds: 0.3,
          dwellSeconds: 0.1,
          closeSeconds: 0.3,
        },
      }).node,
      promises: [
        {
          type: "order",
          instants: [event("opened"), event("closing"), event("snipped")],
        },
        {
          type: "travel",
          point: ring,
          from: start,
          to: event("opened"),
          measure: "distance",
          minimum: AutoMovieCoreFilmTolerance.SITE,
        },
        {
          type: "travel",
          point: ring,
          from: start,
          to: event("snipped"),
          measure: "distance",
          maximum: AutoMovieCoreFilmTolerance.SITE,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightHand" },
          from: start,
          to: event("opened"),
          measure: "distance",
          maximum: AutoMovieCoreFilmTolerance.SITE,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "scissors",
          open: true,
          during: {
            type: "between",
            from: start,
            to: { type: "film", bound: "end" },
          },
        },
      ],
    },
  ];
}
