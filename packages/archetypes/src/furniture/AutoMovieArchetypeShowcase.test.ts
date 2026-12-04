import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeShowcase as Showcase } from "../index";

test("each showcase model keeps its measured case, edge and mass together", (): void => {
  const inch: number = 0.0254;
  const pound: number = 0.45359237;
  for (const [model, inches, pounds] of [
    ["PW/SC482", 48, 170],
    ["PW/SC702", 70, 190],
  ] as const) {
    const item = Showcase.create({ model });
    const box = item.shapes().find((shape) => shape.id === "case");
    assert.ok(box?.kind === "box", model);
    const half = box.halfExtents;
    const edge = item.affordance("edge").frame.translation;
    assert.ok(Math.hypot(half.x - inches * inch / 2, half.y - 19 * inch, half.z - 10 * inch) <= 1e-9, model);
    assert.ok(Math.hypot(edge.x, edge.y - 38 * inch, edge.z - 10 * inch) <= 1e-9, model);
    assert.ok(Math.abs(item.properties.mass - pounds * pound) <= 1e-9, model);
  }
});
