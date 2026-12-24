import assert from "node:assert/strict";
import type {
  AutoMovieRenderMetric,
  IAutoMovieFluidDomain,
  IAutoMovieMeasureRenderSimulation,
  IAutoMovieRenderAnalysisGap,
  IAutoMovieRenderPlanting,
} from "@automovie/interface";
import { test } from "vitest";

import { measureInventorySimulation } from "./measureInventorySimulation";
import { fluidDomain } from "../test/inventory/fluidDomain";
import { plantingCluster } from "../test/inventory/plantingCluster";
import { plantingRecipe } from "../test/inventory/plantingRecipe";

/** What a bed of one plant costs, with its stated mesh counts. */
function bed(
  planting: Partial<IAutoMovieRenderPlanting>,
): IAutoMovieMeasureRenderSimulation.IResult & {
  gaps: IAutoMovieRenderAnalysisGap[];
} {
  const gaps: IAutoMovieRenderAnalysisGap[] = [];
  return {
    ...measureInventorySimulation({
      subject: {
        scene: { id: "empty", name: null, nodes: [], cameras: [], lights: [] },
        models: [],
        plantings: [
          {
            owner: null,
            cluster: plantingCluster(),
            domain: plantingRecipe({
              foliage: {
                density: 4,
                minLevel: 1,
                size: { x: 0.05, y: 0.1, z: 0.05 },
                scaleJitter: 0,
                rollJitter: 0,
              },
            }),
            branchMaterial: null,
            leafMaterial: null,
            wood: { vertices: 100, triangles: 150 },
            leaves: { vertices: 40, triangles: 20 },
            ...planting,
          },
        ],
      },
      triangles: 0,
      vertices: 0,
      drawCalls: 0,
      instanceSlots: 0,
      simulatedNodes: 0,
      gaps,
      add: () => {},
      cite: () => {},
    }),
    gaps,
  };
}

test("costs a planting bed one matrix per member in each of its two batches", (): void => {
  const { drawCalls, instanceSlots, triangles, vertices, simulatedBytes, gaps } = bed({});
  // Six members, whatever the number of branches and leaves.
  assert.deepEqual([drawCalls, instanceSlots], [2, 12]);
  assert.deepEqual([triangles, vertices], [6 * (150 + 20), 6 * (100 + 40)]);
  assert.deepEqual(gaps, []);
  assert.equal(bed({ cluster: plantingCluster({ count: 1 }) }).simulatedBytes, simulatedBytes);
});

test("draws no leaf batch for a bare plant and states what it could not measure", (): void => {
  const bare = bed({ domain: plantingRecipe() });
  assert.deepEqual([bare.drawCalls, bare.instanceSlots, bare.triangles], [1, 6, 6 * 150]);
  assert.deepEqual(
    bed({ wood: null }).gaps.map(({ metric }) => metric),
    ["triangles", "vertices", "geometryBytes"],
  );
});

test("sums what drawables of any kind state and reports the one that states nothing", (): void => {
  const gaps: IAutoMovieRenderAnalysisGap[] = [];
  const cited: (string | null)[] = [];
  const cost = { triangles: 900, vertices: 1200, drawCalls: 1, instanceSlots: 300, geometryBytes: 48_000 };
  const record = { label: null, owner: null, materials: ["smoke"] };
  const measured = measureInventorySimulation({
    subject: {
      scene: { id: "empty", name: null, nodes: [], cameras: [], lights: [] },
      models: [],
      drawables: [
        { ...record, id: "smoke:chimney", kind: "smoke", nodes: ["smoke:chimney"], cost },
        { ...record, id: "hair:mane", kind: "hair", nodes: ["hair:mane", "hair:mane/tips"], cost: null },
      ],
    },
    triangles: 10, vertices: 20, drawCalls: 2, instanceSlots: 0, simulatedNodes: 0, gaps,
    add: () => {},
    cite: (material) => { cited.push(material); },
  });
  assert.deepEqual([measured.triangles, measured.vertices, measured.drawCalls, measured.instanceSlots,
    measured.simulatedNodes, measured.simulatedBytes], [910, 1220, 3, 300, 3, 48_000]);
  assert.deepEqual(cited, ["smoke", "smoke"]);
  assert.deepEqual(gaps.map(({ metric }) => metric), ["triangles", "vertices", "drawCalls", "instanceSlots", "geometryBytes"]);
  assert.ok(gaps.every(({ reason }) => reason.includes('"hair:mane"')));
});

test("accounts for the full corner lattice and drawable cells of thin water domains", (): void => {
  for (const [solid, triangles, draws] of [
    [[false, false], 4, 1],
    [[false, true], 2, 1],
    [[true, true], 0, 0],
  ] as const) {
    const domain: IAutoMovieFluidDomain = fluidDomain({
      solid: [...solid],
      depth: solid.map((cell: boolean): number => cell ? 0 : 0.5),
    });
    const costs: Map<AutoMovieRenderMetric, number> = new Map();
    const gaps: IAutoMovieRenderAnalysisGap[] = [];
    const materials: string[] = [];
    const measured: IAutoMovieMeasureRenderSimulation.IResult =
      measureInventorySimulation({
        subject: {
          scene: { id: "empty", name: null, nodes: [], cameras: [], lights: [] },
          models: [],
          waterBodies: [{
            id: "pond",
            owner: null,
            nodes: [],
            domain,
            material: null,
            cells: null,
            particles: null,
          }],
        },
        triangles: 0,
        vertices: 0,
        drawCalls: 0,
        instanceSlots: 0,
        simulatedNodes: 0,
        gaps,
        add: (owner: string, source: string, metric: AutoMovieRenderMetric, cost: number): void => {
          assert.equal(owner, "water-body:pond");
          assert.equal(source, 'waterBodies["pond"]');
          costs.set(metric, cost);
        },
        cite: (_material: string | null, owner: string): void => {
          materials.push(owner);
        },
      });
    const bytes: number = 240 + 12 * triangles;
    assert.deepEqual(
      [measured.vertices, measured.triangles, measured.drawCalls, measured.fluidCells, measured.simulatedBytes],
      [6, triangles, draws, 2, bytes],
    );
    assert.deepEqual(
      [costs.get("vertices"), costs.get("triangles"), costs.get("drawCalls"), costs.get("geometryBytes")],
      [6, triangles, draws, bytes],
    );
    assert.deepEqual(materials, draws === 0 ? [] : ["water-body:pond"]);
    assert.deepEqual(gaps, []);
  }
});
