import type { IAutoMovieModelPublication } from "@automovie/interface";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_INPUTS } from "./internal/CART_INPUTS";
import { CART_SPECIMENS } from "./internal/CART_SPECIMENS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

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

const MODELS: readonly AutoMovieArchetypeCart.Model[] = [
  "multiUse", "dennettGig", "edo89210382", "edo90360001", "powerhouse245268",
  "carter120", "carter121", "carter122", "carter161", "carter332", "carter333",
  "brewster", "minerStevens", "peters",
];

const FORMS = KINDS.flatMap((kind) => [
  { kind, model: undefined },
  ...MODELS.filter((model) => AutoMovieArchetypeCart.MODELS.figures[kind]?.[model])
    .map((model) => ({ kind, model })),
]);
/** The parts by the ids the cart declares; one of several forms counts once. */
function namesOf(cart: IAutoMovieModelPublication.IRest): string[] {
  return [...new Set(cart.parts.map(({ id, name }) => name ?? id))];
}

/** Where a built part is placed. */
function placeOf(
  cart: IAutoMovieModelPublication.IRest,
  id: string,
): { x: number; y: number; z: number } {
  const part = cart.parts.find(({ name }) => name === id);
  assert.ok(part !== undefined && part.transform !== null, `${id} is unplaced`);
  return part.transform.translation;
}

/** A wheel carries its cart: every one touches the floor and none sinks. */
describe("a cart's wheels rest on the floor", (): void => {
  for (const params of FORMS)
    test(`${params.kind} ${params.model ?? ""}`, (): void => {
      const publication = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeCart.create({ location: { file: "src/executable/cases/cartFloor.test.ts", line: 51, column: 32 },
          ...params,
          ...CART_INPUTS[params.kind],
          measurements: CART_SPECIMENS,
        }, 1)),
      );
      const cart = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent", "direction"], sites: [],
      }));
      const extent = (id: string, axis: "x" | "y" | "z") =>
        requireArchetypeFixture(reader.read({
          type: "extent", state: {}, parts: [id],
          along: { x: 0, y: 0, z: 0, [axis]: 1 },
        }));
      const middle = (id: string, axis: "x" | "y" | "z"): number => {
        const { min, max } = extent(id, axis);
        return (min + max) / 2;
      };
      const wheels: string[] = namesOf(cart).filter((id) =>
        /^wheel$|wheel-(left|right)$|^castor-/.test(id),
      );
      assert.ok(wheels.length > 0, "no wheel is built");
      const off: string[] = wheels.flatMap((id): string[] => {
        const lowest = extent(id, "y").min;
        return Math.abs(lowest) <= 0.001
          ? []
          : [`${id} lowest at ${lowest.toFixed(4)} m`];
      });
      assert.deepEqual(off, []);

      // Each road wheel's hub ends with its axle, the left one toward +X.
      const apart: string[] = wheels.flatMap((id): string[] => {
        const found: RegExpExecArray | null = /^(.*)wheel-(left|right)$/.exec(
          id,
        );
        if (found === null) return [];
        const [, prefix, side] = found;
        const end = side === "left" ? "max" : "min";
        const gap =
          extent(`${prefix}hub-${side}`, "x")[end] - extent(`${prefix}axle`, "x")[end];
        return Math.abs(gap) <= 0.001
          ? []
          : [`${id}'s hub ends ${gap.toFixed(4)} m off the end of ${prefix}axle`];
      });
      assert.deepEqual(apart, []);
      if (params.kind === "trolley" || params.kind === "wheelbarrow") return;

      // Each wheel's hub turns about the wheel's own middle.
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

      // Each wheel has its spokes at equal turns about the axle, in the middle of
      // its rim, and its hub turns them with it.
      for (const id of wheels) {
        const [, prefix, side] = /^(.*)wheel-(left|right)$/.exec(id)!;
        const centre = {
          x: middle(id, "x"),
          y: middle(id, "y"),
          z: middle(id, "z"),
        };
        const spokes: string[] = namesOf(cart).filter((one) =>
          new RegExp(`^${prefix}spoke-${side}-\\d+$`).test(one),
        );
        if (params.kind === "chariot")
          assert.equal(spokes.length, 6, `${id} spokes`);
        else assert.ok(spokes.length >= 12, `${id} has ${spokes.length} spokes`);
        for (const spoke of spokes) {
          const off: number = placeOf(cart, spoke).x - centre.x;
          assert.ok(
            Math.abs(off) <= 0.001,
            `${spoke} stands ${off.toFixed(4)} m off the rim's middle`,
          );
        }
        const turns = (state: Record<string, number[]>): number[] =>
          spokes.map((spoke) => {
            const { angleDegrees } = requireArchetypeFixture(reader.read({
              type: "direction", state,
              from: "y", to: { from: { center: id }, to: { part: spoke } },
              around: "x",
            }));
            assert.notEqual(angleDegrees, null);
            return angleDegrees!;
          });
        const rest = turns({});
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
        const turned = turns({ [hub.id]: [10] });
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
