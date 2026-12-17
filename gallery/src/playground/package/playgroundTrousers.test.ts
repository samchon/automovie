import {
  AutoMovieCoreGarmentCompiler,
  AutoMovieCoreGarmentWearer,
} from "@automovie/core";
import { AutoMovieHumanBodyAnatomy } from "@automovie/human";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";
import { playgroundTrousers } from "./playgroundTrousers";

const garment: IPlaygroundComposition.IGarment = {
  subject: "trousers",
  kind: "trousers",
  wearer: "p",
};

const bodies: string[] = Object.keys(PLAYGROUND_BODIES);

/** The body with the smallest or the largest hips. */
function byHips(pick: "smallest" | "largest"): string {
  const hips = (body: string): number =>
    AutoMovieHumanBodyAnatomy.resolve(PLAYGROUND_BODIES[body]!.parameters)
      .hipCircumference;
  return [...bodies].sort((a, b) => hips(a) - hips(b))[
    pick === "smallest" ? 0 : bodies.length - 1
  ]!;
}

/** Trousers cut to one body's measures, worn at rest on another. */
function wearOn(cutFor: string, wornBy: string) {
  const cut = playgroundTrousers.draft(cutFor);
  assert.ok(cut.success, JSON.stringify(cut));
  const { canonical } = PlaygroundBodies.get(wornBy);
  const wearer = AutoMovieCoreGarmentWearer.body(canonical);
  assert.ok(wearer.success, JSON.stringify(wearer));
  const hips = canonical.profile.segments.find(
    ({ bone }) => bone === "hips",
  )!.neutral;
  const tape = AutoMovieHumanBodyAnatomy.resolve(
    PLAYGROUND_BODIES[wornBy]!.parameters,
  );
  return AutoMovieCoreGarmentCompiler.wear(cut.value, {
    wearer: wearer.value,
    at: { ...hips.position, y: tape.waistHeight / 1000 },
    fabric: playgroundTrousers.FABRIC,
    clearance: playgroundTrousers.CLEARANCE,
    stretch: playgroundTrousers.STRETCH,
  });
}

describe("playgroundTrousers", (): void => {
  it("cuts a pair from each body's own measures", (): void => {
    assert.deepEqual(
      bodies.flatMap((body: string): string[] => {
        const cut = playgroundTrousers.draft(body);
        return cut.success ? [] : [`${body}: ${JSON.stringify(cut.errors)}`];
      }),
      [],
    );
  });

  it("takes the trousers cut to each body's own measures onto that body", (): void => {
    const refused: Record<string, string[]> = {};
    for (const body of bodies) {
      const worn = playgroundTrousers(garment, {
        subject: "p",
        body,
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [],
      });
      if (!worn.success)
        refused[body] = worn.errors.map(
          (error: { reason: string }): string => error.reason,
        );
    }
    assert.deepEqual(refused, {});
  });

  it("refuses the largest performer in the smallest one's cut for its stretch alone", (): void => {
    const fit = wearOn(byHips("smallest"), byHips("largest"));
    assert.ok(!fit.success, "the wider performer is refused");
    assert.deepEqual(
      fit.errors.map(({ axis }: { axis: string }): string => axis),
      ["stretch"],
      JSON.stringify(fit.errors),
    );
  });

  it("takes the largest performer once the trousers are cut from that performer's own measures", (): void => {
    const fit = wearOn(byHips("largest"), byHips("largest"));
    assert.ok(fit.success, JSON.stringify(fit));
  });
});
