import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanBodyAnatomy } from "@automovie/human";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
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

  it("declares the followed trousers prop for each body's own measures", (): void => {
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
      if (!worn.success) {
        refused[body] = worn.errors.map(
          (error: { reason: string }): string => error.reason,
        );
        continue;
      }
      assert.equal(worn.value.id, garment.subject);
      assert.equal(worn.value.soft?.type, "clothFollow");
      if (worn.value.soft?.type === "clothFollow") {
        assert.equal(worn.value.soft.wearer, "p");
        assert.equal(worn.value.soft.cloth.type, "layer");
        if (worn.value.soft.cloth.type === "layer") {
          assert.equal(worn.value.soft.cloth.layer, garment.subject);
          assert.equal(worn.value.soft.cloth.band.joint, "hips");
          // The band holds by its fit alone.
          assert.equal(worn.value.soft.cloth.band.depth, undefined);
          const dressing = worn.value.soft.cloth.dressing;
          assert.equal(dressing.type, "dressing");
          if (dressing.type === "dressing") {
            const layer = dressing.layers[0];
            assert.ok(layer?.fabric.indexed !== undefined);
            assert.ok(layer.fabric.indexed.stretchCompliance > 0);
            assert.ok((layer.fabric.indexed.dihedralCompliance ?? 0) > 0);
          }
        }
      }
    }
    assert.deepEqual(refused, {});
  });

  it("refuses the largest performer in the smallest one's cut through the compiler dressing product", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const dressing = playgroundTrousers.dressing(
        garment,
        { subject: "p", body: byHips("largest") },
        byHips("smallest"),
      );
      const fit = compiler.model.product(dressing, { type: "layers" });
      assert.ok(!fit.success, "the wider performer is refused");
      assert.ok(fit.errors.length > 0, JSON.stringify(fit.errors));
    } finally {
      compiler.close();
    }
  });
});
