import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieModelPlace, IAutoMovieModelProducts, IAutoMoviePhysicalShape, IAutoMovieRigLink } from "@automovie/interface";
import { AutoMoviePhysicsFluidDrag } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IRigFinding } from "./IRigFinding";
import { modelLeaves } from "./modelLeaves";
import { modelRig } from "./modelRig";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about Z, so the limb reaches up and bends along the X of the model. */
const UP = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const frame = { translation: { x: 0, y: 1, z: 0 }, rotation: UP, scale: { x: 1, y: 1, z: 1 } };

/** One metre long along X, 0.1 m across Y and 0.2 m across Z of the joint. It bends along Y and shows 0.2 m² there. */
const plank: IAutoMoviePhysicalShape = {
  kind: "box", id: "plank", material: "wood", halfExtents: { x: 0.5, y: 0.05, z: 0.1 },
  transform: { position: { x: 0.5, y: 0, z: 0 }, rotation: STILL },
};
const joint: IAutoMovieModelProducts.IJoint = {
  id: "bough", kind: "hinge", parent: null, parts: ["plank"], rest: frame,
  axes: [{ channel: "travel", direction: { x: 0, y: 0, z: 1 }, unit: "deg", range: [-30, 30] }],
};
const place = (leaves: number, drag?: number): IAutoMovieModelPlace => ({
  id: "bough", kind: "hinge", frame, extent: null,
  beam: { length: 1, radius: 0.05, tip: 0.05, stiffness: 1e9, density: 500, leaves, damping: 0.1, ...(drag !== undefined && { drag }) },
});

function leaf(affordance: IAutoMovieModelPlace, solids: readonly IAutoMoviePhysicalShape[] = [plank], flow?: IAutoMovieRigLink["flow"]) {
  const source = modelSource({ joints: [joint], affordances: [affordance] });
  const tree = AutoMovieGeometryRigReadingOperations.modelTree(source);
  const links: readonly IAutoMovieRigLink[] = [
    { id: tree.root, mass: null, solids: [] }, { id: "bough", mass: null, solids, ...(flow && { flow }) },
  ];
  const report: IRigFinding[] = [];
  return { tree, links, report, leafy: modelLeaves(source, tree, links, report) };
}

describe("The leaves of a limb in the wind", (): void => {
  test("add their area to that of the limb where the wind bends it", (): void => {
    // Leaves of 0.1 m² at a drag of 2 count as much as the 0.2 m² of the plank, and 0.6 m² six times as much.
    for (const [leaves, drag, times] of [[0.2, undefined, 2], [0.1, 2, 2], [0.6, 2, 7]] as const) {
      const { tree, leafy, report, links } = leaf(place(leaves, drag));
      assert.ok(nclose(leafy[1]!.flow!.drag!, times, 1e-12));
      const pushed = AutoMoviePhysicsFluidDrag.measureArea({
        links: [leafy[1]!], frames: tree.frames, out: { x: 1, y: 0, z: 0 }, flow: leafy[1]!.flow!,
      });
      assert.ok(nclose(pushed.value, 0.2 * times, 1e-12));
      assert.equal(leafy[0], links[0]);
      assert.deepEqual(report, []);
    }
  });

  test("change nothing where a limb has none or a measured drag holds them", (): void => {
    for (const { leafy, links, report } of [leaf(place(0)), leaf(place(0.2), [plank], { drag: 0.7 })]) {
      assert.equal(leafy, links);
      assert.deepEqual(report, []);
    }
  });

  test("are told where the limb has no solid that they could push", (): void => {
    const { leafy, links, report } = leaf(place(0.2), []);
    assert.equal(leafy, links);
    assert.deepEqual(report.map(({ kind, severity, segments, value }) => [kind, severity, segments, value]),
      [["missing", "warning", ["joints", "bough", "beam", "leaves"], 0.2]]);
  });

  test("reach the rig of a model", (): void => {
    const source = modelSource({ joints: [joint], affordances: [place(0.2)], solids: {
      // The solids of a source are in the axes of the model: up from the joint, and 0.1 m across X.
      plank: [{ ...plank, transform: { position: { x: 0, y: 1.5, z: 0 }, rotation: UP } }],
    } });
    const { links } = modelRig(source).value;
    assert.ok(nclose(links.find(({ id }) => id === "bough")!.flow!.drag!, 2, 1e-9));
    assert.ok(links.every(({ id, flow }) => id === "bough" || flow === undefined));
  });
});
