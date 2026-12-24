import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { prepareBodyPropDistance } from "./prepareBodyPropDistance";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/**
 * The handler and the cart share the animals' displayed routes: the walker's
 * hand closes on the dog's lead and stays on it, and the cart's coupling stays
 * at the ox's hitch.
 */
export const checkAnimalDraft: checkSceneTakes.IReader = {
  scene: "dog-and-ox",
  takes: [0],
  read: ({ composition, performance, compiler }): void => {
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

    const grips = performance.contacts.filter(({ kind, performer, support }): boolean =>
      kind === "grip" && performer === "walker" &&
      support.kind === "prop" && support.subject === "dog" && support.point === "lead");
    assert(grips.length > 0, "The walker declares no grip on the dog's lead");
    const collar = composition.objects?.find(({ subject }): boolean => subject === "dog")?.params?.collar;
    const radius: unknown = typeof collar === "object" && collar !== null && "leadRadius" in collar
      ? collar.leadRadius
      : undefined;
    assert(typeof radius === "number", "The dog wears a lead with a radius");
    // The lead where the hand holds it.
    const lead: IAutoMoviePhysicalShape = {
      kind: "sphere", id: "lead", material: "lead", radius,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    };
    const bones = readPerformance.bones(performance, "walker");
    for (const { part, start, end: release } of grips) {
      assert(part === "leftHand" || part === "rightHand", `The walker holds the lead with the ${part}`);
      const hand: RegExp = part === "leftHand" ? /^left(Hand|Thumb|Index|Middle|Ring|Little)/u : /^right(Hand|Thumb|Index|Middle|Ring|Little)/u;
      const distance = prepareBodyPropDistance(
        compiler,
        composition, "walker", (bone: AutoMovieHumanoidBone): boolean => hand.test(bone),
      );
      for (const time of contactTimes(start, release, [])) {
        const gap: number = distance(bones(time), { shapes: [lead], pose: { position: dog(time), rotation: IDENTITY } });
        assert(
          gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          `The walker's ${part} is ${(gap * 1000).toFixed(1)} mm off the lead at ${time} s`,
        );
      }
    }
  },
};
