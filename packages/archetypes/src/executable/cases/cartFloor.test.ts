import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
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

/** Where a built part is placed. */
function placeOf(
  cart: AutoMovieArchetype,
  id: string,
): { x: number; y: number; z: number } {
  const part = cart.parts.find((one) => one.id === id);
  assert.ok(part !== undefined && part.transform !== null, `${id} is unplaced`);
  return part.transform.translation;
}

/** A part's middle across the cart. */
function middleX(cart: AutoMovieArchetype, id: string): number {
  return readArchetypeMeasure(cart, {
    type: "distance",
    from: { at: {} },
    to: { parts: [id], align: { x: "center" } },
    along: "x",
  });
}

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

      // Each wheel shows its spokes at equal turns about the axle, 35 mm
      // outboard of the axle's end, and its hub turns them with it.
      for (const id of wheels) {
        const [, prefix, side] = /^(.*)wheel-(left|right)$/.exec(id)!;
        const centre = {
          x: middleX(cart, id),
          y: middle(id, "y"),
          z: middle(id, "z"),
        };
        const spokes: string[] = cart.parts
          .map((part) => part.id)
          .filter((one) =>
            new RegExp(`^${prefix}spoke-${side}-\\d+$`).test(one),
          );
        if (params.kind === "chariot")
          assert.equal(spokes.length, 6, `${id} spokes`);
        else assert.ok(spokes.length >= 12, `${id} has ${spokes.length} spokes`);
        for (const spoke of spokes) {
          const at = placeOf(cart, spoke);
          const outboard: number =
            (at.x - centre.x) * (side === "left" ? 1 : -1);
          assert.ok(
            Math.abs(outboard - 0.035) <= 0.001,
            `${spoke} stands ${outboard.toFixed(4)} m outboard`,
          );
        }
        const turns = (of: AutoMovieArchetype): number[] =>
          spokes.map((spoke) => {
            const at = placeOf(of, spoke);
            return (
              ((Math.atan2(at.z - centre.z, at.y - centre.y) * 180) / Math.PI +
                360) %
              360
            );
          });
        const rest: number[] = turns(cart);
        const ordered: number[] = [...rest].sort((a, b) => a - b);
        ordered.forEach((turn, k): void => {
          const next: number = ordered[(k + 1) % ordered.length]!;
          const step: number = (next - turn + 360) % 360;
          assert.ok(
            Math.abs(step - 360 / ordered.length) <= 0.01,
            `${id} spokes ${step.toFixed(2)} degrees apart`,
          );
        });

        const hub = spins.find(
          ({ frame }) =>
            Math.abs(frame.translation.x - centre.x) <= 0.001 &&
            Math.abs(frame.translation.z - centre.z) <= 0.001,
        );
        assert.ok(hub !== undefined, `${id} has no hub`);
        const turned: number[] = turns(
          requireArchetypeFixture(cart.articulate({ [hub.id]: 10 })),
        );
        turned.forEach((turn, k): void => {
          const moved: number = ((turn - rest[k]! + 540) % 360) - 180;
          assert.ok(
            Math.abs(Math.abs(moved) - 10) <= 0.01,
            `${spokes[k]} turned ${moved.toFixed(2)} degrees with ${hub.id}`,
          );
        });
      }
    });
});
