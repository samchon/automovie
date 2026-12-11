import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import { strict as assert } from "node:assert";

import type { checkSceneTakes } from "./checkSceneTakes";

/** The handler and the cart share the animals' displayed routes. */
export const checkAnimalDraft: checkSceneTakes.IReader = {
  scene: "dog-and-ox",
  takes: [0],
  read: ({ performance }): void => {
    const dog = performance.site("dog", "lead");
    const ox = performance.site("ox", "hitch");
    const cart = performance.site("ox-cart", "coupling");
    const end = Math.min(2, performance.end);
    assert(AutoMovieEngineVector3.distance(dog(0).position, dog(end).position) > 0.5);
    assert(AutoMovieEngineVector3.distance(cart(0).position, cart(end).position) > 0.5);
    for (const time of [0, end / 2, end]) {
      const gap = AutoMovieEngineVector3.distance(ox(time).position, cart(time).position);
      assert(gap <= AutoMovieEngineFilmTolerance.SITE, `The cart coupling misses the posed ox at ${time} s`);
    }
  },
};
