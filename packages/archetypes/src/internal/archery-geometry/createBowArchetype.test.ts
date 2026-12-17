import assert from "node:assert/strict";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
import { assertArchetypeSurfaces } from "../test/archetypes/assertArchetypeSurfaces";
import { createBowArchetype } from "./createBowArchetype";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** Every read model of every hand-drawn kind. */
const BOWS: readonly AutoMovieArchetypeBow.IParams[] = AutoMovieArchetypeBow.KINDS.filter((kind) => kind !== "crossbow").flatMap((kind) =>
  // The pair comes from the kind's own table entry, which the variant types follow.
  Object.keys(AutoMovieArchetypeBow.MODELS[kind]).map((model) => ({ kind, model }) as AutoMovieArchetypeBow.IParams),
);

/** Payne-Gallwey's cranequin spans 5 1/2 in over thirty turns (The Crossbow, p. 134). */
const SPAN: number = 5.5 * INCH;
const TURNS: number = 30 * 360;

describe("createBowArchetype", (): void => {
  test("makes a longbow's limbs and grip of wood and leaves its string unstated", (): void => {
    // Wood on concrete rests at 0.61 to 0.88; no source gives a kinetic value.
    assertArchetypeSurfaces(requireArchetypeFixture(createBowArchetype({ kind: "longbow" }, 1)), { lowerLimb: "wood", upperLimb: "wood", grip: "wood", string: null }, [(0.61 + 0.88) / 2, undefined]);
  });

  test("draws the nock from the brace height to the kind's draw length", (): void => {
    for (const [kind, draw] of [["longbow", 30], ["recurve", 28], ["horseBow", 31]] as const) {
      const bow = requireArchetypeFixture(createBowArchetype({ kind }, 2));
      const grip: IAutoMovieVector3 = bow.affordance("grip").frame.translation;
      const drawn = requireArchetypeFixture(bow.articulate({ string: bow.affordance("string").travel! }));
      assert.ok(Math.abs(drawn.affordance("nock").frame.translation.z - grip.z - draw * INCH) <= 1e-9, kind);
    }
  });

  test("bends the limbs with the string: tips on their arcs, halves of one length joined at the nock", (): void => {
    for (const [params, input, full] of [
      ...BOWS.map((bow) => [bow, "string", undefined] as const),
      [{ kind: "crossbow" }, "crank", TURNS] as const,
    ]) {
      const bow = requireArchetypeFixture(createBowArchetype(params));
      const label: string = `${params.kind} ${params.model}`;
      const stroke: number = full ?? bow.affordance("string").travel!;
      const braced: IAutoMovieVector3 = bow.affordance("nock").frame.translation;
      const halves = ["string-upper", "string-lower"] as const;
      const hinge = { "string-upper": bow.affordance("upperLimb").frame.translation, "string-lower": bow.affordance("lowerLimb").frame.translation };
      const tip = (half: (typeof halves)[number]): IAutoMovieVector3 => requireArchetypeFixture(bow.span(half)).from;
      for (let k: number = 0; k <= 10; ++k) {
        const drawn = requireArchetypeFixture(bow.articulate({ [input]: (k / 10) * stroke }));
        const nock: IAutoMovieVector3 = drawn.affordance("nock").frame.translation;
        for (const half of halves) {
          const line = requireArchetypeFixture(drawn.span(half));
          const at: string = `${label} ${half} at ${k}/10`;
          assert.ok(Math.abs(AutoMovieCoreVector3.distance(line.from, hinge[half]) - AutoMovieCoreVector3.distance(tip(half), hinge[half])) <= 1e-9, `${at}: tip leaves its arc`);
          assert.ok(AutoMovieCoreVector3.distance(line.to, nock) <= 1e-9, `${at}: leaves the nock`);
          // The inextensible string, within its radius.
          assert.ok(Math.abs(AutoMovieCoreVector3.distance(line.from, line.to) - AutoMovieCoreVector3.distance(tip(half), braced)) <= AutoMovieArchetypeBow.STRING, `${at}: stretched`);
        }
        assert.ok(Math.hypot(nock.x - braced.x, nock.y - braced.y) <= 1e-4, `${label} at ${k}/10: nock off the line of flight`);
      }
    }
  });

  test("spans a crossbow's string back along the stock over the crank's thirty turns", (): void => {
    const bow = requireArchetypeFixture(createBowArchetype({ kind: "crossbow" }));
    const braced: IAutoMovieVector3 = bow.affordance("nock").frame.translation;
    for (const turned of [0, TURNS / 2, TURNS]) {
      const nock: IAutoMovieVector3 = requireArchetypeFixture(bow.articulate({ crank: turned })).affordance("nock").frame.translation;
      assert.ok(Math.abs(braced.z - nock.z - (turned * SPAN) / TURNS) <= 1e-9, `${turned}`);
    }
    for (const state of [{ string: 0.01 }, { crank: -1 }, { crank: TURNS + 1 }])
      assertArchetypeRefused(bow.articulate(state), {}, JSON.stringify(state));
  });

  test("rests a hand bow's lower limb on the floor", (): void => {
    for (const kind of ["longbow", "recurve", "horseBow"] as const) {
      const bow = requireArchetypeFixture(createBowArchetype({ kind }, 5));
      const limb = bow.parts.find((part): boolean => part.id === "lowerLimb");
      if (limb?.geometry.type !== "primitive" || limb.geometry.shape.type !== "cylinder" || limb.transform === null) assert.fail(kind);
      const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(limb.transform.rotation, { x: 0, y: 1, z: 0 });
      const { radius, height } = limb.geometry.shape;
      // Its collider is a capsule as long as the limb.
      const low: number = limb.transform.translation.y - Math.abs(axis.y) * (height / 2 - radius) - radius;
      assert.ok(Math.abs(low) <= 1e-9, kind);
    }
  });

  test("hinges a recurve's and a horse bow's limbs at the ends of a riser that never moves", (): void => {
    for (const kind of ["recurve", "horseBow"] as const) {
      const bow = requireArchetypeFixture(createBowArchetype({ kind }, 4));
      assert.ok(bow.parts.some((part): boolean => part.id === "riser"), kind);
      assert.ok(!bow.affordances.some((a): boolean => (a.parts ?? []).includes("riser")), kind);
      assert.ok(bow.affordance("upperLimb").frame.translation.y > bow.affordance("grip").frame.translation.y, kind);
    }
  });

  test("refuses a limb named in a state, its leader being the string", (): void => {
    for (const params of BOWS)
      assertArchetypeRefused(requireArchetypeFixture(createBowArchetype(params)).articulate({ upperLimb: 10 }), {});
  });
});
