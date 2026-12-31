import type {
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { planarCross } from "../planar-intersection/planarCross";
import { sewPanels } from "./sewPanels";

const STEP: number = 2 ** -52;
const DENSITY: number = 0.25;

/**
 * A right triangle with legs of 2, from which a smaller one of half the height is cut out. The
 * corner H of the hole lies at the middle of the slanted side PQ.
 */
const drawn = (
  q: IAutoMovieVector2, h: IAutoMovieVector2, scale: number, first: number,
): IAutoMovieGarmentPanel => {
  const at = ({ x, y }: IAutoMovieVector2): IAutoMovieVector2 => ({ x: x * scale, y: y * scale });
  const edge = (id: string, points: readonly IAutoMovieVector2[]): IAutoMovieGarmentEdge =>
    ({ id, allowance: 0, opening: id, points: points.map(at) });
  const p: IAutoMovieVector2 = { x: 0, y: 0 };
  const r: IAutoMovieVector2 = { x: 0, y: 2 };
  const m: IAutoMovieVector2 = { x: 0.5, y: 1 };
  const k: IAutoMovieVector2 = { x: 0.75, y: 1.5 };
  const sides: readonly IAutoMovieGarmentEdge[] = [edge("pq", [p, q]), edge("qr", [q, r]), edge("rp", [r, p])];
  return {
    id: "panel",
    grain: { x: 0, y: 1 },
    edges: [...sides.slice(first), ...sides.slice(0, first)],
    // The cloth lies to the left of both lips, so they go round the hole clockwise.
    openings: [{ id: "hole", lips: [edge("lower", [h, m]), edge("upper", [m, k, h])] }],
  };
};

const sewn = (panel: IAutoMovieGarmentPanel): IAutoMovieGarmentTopology =>
  sewPanels()([panel], [], [], [], [], [], DENSITY).topology!;

const flatFaces = ({ flat, indices }: IAutoMovieGarmentTopology): number =>
  Array.from({ length: indices.length / 3 }, (_, face) => indices.slice(3 * face, 3 * face + 3))
    .filter(([a, b, c]) => planarCross(flat[a!]!, flat[b!]!, flat[c!]!) <= 0).length;

const weighs = ({ masses }: IAutoMovieGarmentTopology, scale: number): void => {
  assert.ok(masses.every((mass) => mass > 0));
  // The outer triangle has an area of 2 and the hole one of 0.5 * 0.5 / 2.
  const expected: number = DENSITY * (2 - 0.125) * scale * scale;
  const total: number = masses.reduce((sum, mass) => sum + mass, 0);
  assert.ok(Math.abs(total - expected) <= 1e-12 * expected, `${total} for ${expected}`);
};

describe("sewPanels", () => {
  it("weighs a face that is narrower than the rounding of its products", () => {
    // Twice the area of PQH is 2 - (2 - 2e)(1 + e) = 2e², which rounds to 0 in binary64.
    const q: IAutoMovieVector2 = { x: 2, y: 2 - 2 * STEP };
    const h: IAutoMovieVector2 = { x: 1 + STEP, y: 1 };
    assert.equal(planarCross({ x: 0, y: 0 }, q, h), 0);
    for (const scale of [2 ** -30, 1, 2 ** 30])
      for (const first of [0, 1, 2]) {
        const topology: IAutoMovieGarmentTopology = sewn(drawn(q, h, scale, first));
        weighs(topology, scale);
        // Without such a face the case would prove nothing.
        if (first === 0) assert.equal(flatFaces(topology), 1);
      }
  });

  it("makes no face without area where the hole touches the outline", () => {
    for (const scale of [2 ** -30, 1, 2 ** 30]) {
      const topology: IAutoMovieGarmentTopology = sewn(drawn({ x: 2, y: 2 }, { x: 1, y: 1 }, scale, 0));
      weighs(topology, scale);
      assert.equal(flatFaces(topology), 0);
    }
  });

  it("refuses a hole that passes the outline by as little", () => {
    // Twice the area of PQH is now (2 - 2e)(1 + e) - 2 = -2e².
    const panel: IAutoMovieGarmentPanel = drawn({ x: 2 - 2 * STEP, y: 2 }, { x: 1, y: 1 + STEP }, 1, 0);
    const mirrored: IAutoMovieGarmentPanel = drawn({ x: 2, y: 2 + 4 * STEP }, { x: 1, y: 1 }, 1, 0);
    for (const past of [panel, mirrored])
      assert.throws(() => sewn(past), (error) => error instanceof RangeError && /crosses/.test(error.message));
  });
});
