import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentControl,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReplayInput } from "./IReplayInput";
import { installGarmentLevels } from "./installGarmentLevels";
import type { installReplay } from "./installReplay";

const topology: IAutoMovieGarmentTopology = {
  flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }], panels: ["p", "p", "p"], particles: [0, 1, 2],
  indices: [0, 1, 2], masses: [1, 1, 1], seams: [], rims: [],
};

/** A triangle of cloth at a depth, on no body. */
function garment(id: string, depth: number, spacing?: number, under?: IReplayInput): IReplayInput {
  const control = spacing === undefined ? undefined : { spacing, topology, shown: [], taken: [] };
  return {
    boundaries: [{ step: 0, capsules: [], anchors: [] }], ...(under && { under }),
    domain: {
      type: "indexed-cloth", version: 1, id, units: "meter", rest: [0, 0, depth, 1, 0, depth, 0, 1, depth],
      mass: [1, 1, 1], indices: [0, 1, 2], states: [], anchors: [], colliders: [], wind: null, selfCollision: true,
      solver: { fixedStepDuration: 1, gravity: { x: 0, y: 0, z: 0 }, drag: 0, iterations: 1, referenceSpeed: 1,
        maxSteps: 1, stretchCompliance: 0 },
    },
    worn: {
      wearer: "person", pattern: { panels: [] }, stretch: 0.1, clearance: 0.01, solids: [], approach: [[]], frames: [[]],
      topology, fabric: { id: "sheet", density: 1, thickness: 0.001, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
      ...(control && { control }),
    },
  };
}

/**
 * Certify a pair with a solver that moves each coarser mesh off by its spacing.
 *
 * It calls the registered definition itself. No compiler session is involved, so nothing
 * here shows that the database keeps a certificate.
 */
function certify(full: IReplayInput, coarse: IReplayInput, failing?: string): IAutoMovieGarmentControl.ICertificate | string {
  type Execute = (context: unknown, key: unknown) => { success: boolean; value: IAutoMovieGarmentControl.ICertificate | string };
  let execute: Execute | undefined;
  const registry = { register: (definition: { execute: Execute }) => {
    execute = definition.execute;
    return definition.execute;
  } } as unknown as IAutoMovieCompilerRegistry;
  const replay = ((_context: IAutoMovieCompilerQueryContext, { input: { domain, worn } }: { input: IReplayInput }) => {
    if (domain.id === failing) return { success: true, value: { success: false, value: null, errors: [{ reason: `${failing} fails` }] } };
    const frame = Float64Array.from((domain as { rest: number[] }).rest, (v, i) => i % 3 === 2 ? v + (worn!.control?.spacing ?? 0) : v);
    return { success: true, value: { success: true, value: { approach: [frame], frames: [frame], forces: [], rims: new Map() } } };
  }) as unknown as ReturnType<typeof installReplay>;
  installGarmentLevels(registry, replay);
  const result = execute!({}, { type: "content", input: { full, coarse } });
  assert.ok(result.success);
  return result.value;
}

test("a coarser solve is certified against the full one, over the garments as its own level moves them", () => {
  const alone = certify(garment("vest", 0), garment("vest", 0, 0.25));
  assert.ok(typeof alone !== "string", String(alone));
  assert.deepEqual(alone.drift, { mean: 0.25, p95: 0.25, maximum: 0.25 });
  assert.equal(alone.intersections, 0);

  // The full vest would lie clear of the coat. A corner of the coarser one reaches through the inside of it, where
  // no edge of one garment meets an edge of the other.
  const tilted = garment("vest", 0, 0.25);
  (tilted.domain as { rest: number[] }).rest.splice(0, 3, 0.2, 0.2, 0.5);
  const crossed = certify(garment("coat", 0.25, undefined, garment("vest", 0)), garment("coat", 0.25, 0.125, tilted));
  assert.ok(typeof crossed !== "string", String(crossed));
  assert.ok(crossed.intersections > 0);
});

test("a level whose garment or whose lower garment has no solve says why", () => {
  const [full, coarse] = [garment("coat", 0.25, undefined, garment("vest", 0)), garment("coat", 0.25, 0.125, garment("vest", 0, 0.125))];
  assert.equal(certify(full, coarse, "vest"), "vest fails");
  assert.equal(certify(full, coarse, "coat"), "coat fails");
});
