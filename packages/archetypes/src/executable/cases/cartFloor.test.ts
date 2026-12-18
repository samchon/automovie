import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

/** Every kind that rolls on wheels or castors. */
const KINDS: readonly AutoMovieArchetypeCart.Kind[] = [
  "trolley",
  "wheelbarrow",
  "cart",
  "rickshaw",
  "chariot",
  "limber",
  "wagon",
  "carriage",
];

const FIGURES = AutoMovieArchetypeCart.MODELS.figures as Readonly<
  Partial<Record<AutoMovieArchetypeCart.Kind, Readonly<object>>>
>;

/** Each kind in its default form and in every model that was read for it. */
const FORMS: readonly AutoMovieArchetypeCart.IParams[] = KINDS.flatMap(
  (kind): AutoMovieArchetypeCart.IParams[] => [
    { kind },
    ...(
      Object.keys(FIGURES[kind] ?? {}) as AutoMovieArchetypeCart.Model[]
    ).map((model) => ({ kind, model })),
  ],
);

/** A wheel carries its cart: every one touches the floor and none sinks. */
describe("a cart's wheels rest on the floor", (): void => {
  for (const params of FORMS)
    test(`${params.kind} ${params.model ?? ""}`, (): void => {
      const cart = requireArchetypeFixture(
        AutoMovieArchetypeCart.create(params, 1),
      );
      const wheels: string[] = cart.parts
        .map((part) => part.id)
        .filter((id) => /^wheel$|wheel-(left|right)$|^castor-/.test(id));
      assert.ok(wheels.length > 0, "no wheel is built");
      const off: string[] = wheels.flatMap((id): string[] => {
        const lowest: number = readArchetypeMeasure(cart, {
          type: "distance",
          from: { at: {} },
          to: { parts: [id], align: { y: "min" } },
          along: "y",
        });
        return Math.abs(lowest) <= 0.001
          ? []
          : [`${id} lowest at ${lowest.toFixed(4)} m`];
      });
      assert.deepEqual(off, []);

      // Each road wheel sits on its own end of its axle, the left one toward
      // +X.
      const apart: string[] = wheels.flatMap((id): string[] => {
        const found: RegExpExecArray | null = /^(.*)wheel-(left|right)$/.exec(
          id,
        );
        if (found === null) return [];
        const axle: string = `${found[1]}axle`;
        const gap: number = readArchetypeMeasure(cart, {
          type: "distance",
          from: {
            parts: [axle],
            align: { x: found[2] === "left" ? "max" : "min" },
          },
          to: { parts: [id], align: { x: "center" } },
          along: "x",
        });
        return Math.abs(gap) <= 0.001
          ? []
          : [`${id} stands ${gap.toFixed(4)} m off the end of ${axle}`];
      });
      assert.deepEqual(apart, []);
      if (params.kind === "trolley" || params.kind === "wheelbarrow") return;

      // Each wheel's hub turns about the wheel's own middle.
      const middle = (id: string, along: "y" | "z"): number =>
        readArchetypeMeasure(cart, {
          type: "distance",
          from: { at: {} },
          to: { parts: [id], align: { y: "center", z: "center" } },
          along,
        });
      const spins = cart.affordances.filter((one) => /spin$/i.test(one.id));
      assert.equal(spins.length, wheels.length, "a wheel without its hub");
      const astray: string[] = spins.flatMap(({ id, frame }): string[] =>
        wheels.some(
          (wheel) =>
            Math.abs(middle(wheel, "y") - frame.translation.y) <= 0.001 &&
            Math.abs(middle(wheel, "z") - frame.translation.z) <= 0.001,
        )
          ? []
          : [
              `${id} at y ${frame.translation.y.toFixed(4)}, z ${frame.translation.z.toFixed(4)}`,
            ],
      );
      assert.deepEqual(astray, []);
    });
});
