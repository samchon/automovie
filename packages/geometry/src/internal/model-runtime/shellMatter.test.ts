import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { shellMatter } from "./shellMatter";

/** Hulls that were built. */
const WORK: { built: number } = vi.hoisted(() => ({ built: 0 }));
vi.mock(import("../model-form/roundPrimitiveHull"), async (load) => {
  const { roundPrimitiveHull } = await load();
  return { roundPrimitiveHull: (...args: Parameters<typeof roundPrimitiveHull>) => {
    ++WORK.built;
    return roundPrimitiveHull(...args);
  } };
});

test("the inside of a hollow cone or cylinder is weighed without its hull", (): void => {
  for (const type of ["cone", "cylinder"] as const) {
    const form: IModelForm = primitiveForm({ type, radius: 0.3, height: 0.4 });
    WORK.built = 0;
    const { volume } = shellMatter(form, 0.01, type);
    assert.equal(WORK.built, 0);
    // The cone of 3 to 4 to 5 holds a ball of radius 0.15, about whose middle it shrinks.
    const share: number = 1 - 0.01 / 0.15;
    const expected: number = Math.PI * (type === "cone" ? 0.09 * 0.4 / 3 * (1 - share * share * share)
      : 0.09 * 0.4 - 0.29 * 0.29 * 0.38);
    assert.ok(Math.abs(volume - expected) <= 1e-12, `${volume} is not ${expected}`);
  }
});
