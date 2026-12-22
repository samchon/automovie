import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

/** The handler and the cart share the animals' displayed routes. */
export const checkAnimalDraft: checkSceneTakes.IReader = {
  scene: "dog-and-ox",
  takes: [0],
  read: ({ performance }): void => {
    const dog = readPerformance.sitePoint(performance, "dog", "lead");
    const ox = readPerformance.sitePoint(performance, "ox", "hitch");
    const cart = readPerformance.sitePoint(performance, "ox-cart", "coupling");
    const end = Math.min(2, performance.interval.end);
    assert(AutoMovieGeometryVector3.distance(dog(0), dog(end)) > 0.5);
    assert(AutoMovieGeometryVector3.distance(cart(0), cart(end)) > 0.5);
    for (const time of [0, end / 2, end]) {
      const gap: number = AutoMovieGeometryVector3.distance(ox(time), cart(time));
      assert(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `The cart coupling misses the posed ox at ${time} s`);
    }
  },
};
