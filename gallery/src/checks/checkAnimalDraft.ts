import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { strict as assert } from "node:assert";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** The handler and the cart share the animals' displayed routes. */
export const checkAnimalDraft: checkSceneTakes.IReader = {
  scene: "dog-and-ox",
  takes: [0],
  read: ({ performance }): void => {
    const dog = readPerformance.site(performance, "dog", "lead");
    const ox = readPerformance.site(performance, "ox", "hitch");
    const cart = readPerformance.site(performance, "ox-cart", "coupling");
    const end = Math.min(2, performance.interval.end);
    assert(AutoMovieGeometryVector3.distance(requireSceneResult(dog(0)).position, requireSceneResult(dog(end)).position) > 0.5);
    assert(AutoMovieGeometryVector3.distance(requireSceneResult(cart(0)).position, requireSceneResult(cart(end)).position) > 0.5);
    for (const time of [0, end / 2, end]) {
      const gap: number = AutoMovieGeometryVector3.distance(requireSceneResult(ox(time)).position, requireSceneResult(cart(time)).position);
      assert(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `The cart coupling misses the posed ox at ${time} s`);
    }
  },
};
