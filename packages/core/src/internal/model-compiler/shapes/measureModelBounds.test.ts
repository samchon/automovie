import { vclose } from "@automovie/config";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelBounds } from "../IModelBounds";
import type { IModelForm } from "../IModelForm";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelCell } from "./createModelCell";
import { createModelPrimitive } from "./createModelPrimitive";
import { formModelRevolution } from "./formModelRevolution";
import { formModelSweep } from "./formModelSweep";
import { measureModelBounds } from "./measureModelBounds";

const SIN: number = Math.sin(Math.PI / 6);
const COS: number = Math.cos(Math.PI / 6);

/** Leans a part's +Y by 30 degrees toward -X. */
const LEANING: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: {
    x: 0,
    y: 0,
    z: Math.sin(Math.PI / 12),
    w: Math.cos(Math.PI / 12),
  },
};

function expectBounds(
  solid: IModelSolid,
  min: IAutoMovieVector3,
  max: IAutoMovieVector3,
): void {
  const bounds: IModelBounds | null = measureModelBounds({
    solids: [[solid, LEANING]],
    drawn: [],
  });
  const shift = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: x - 1,
    y: y - 2,
    z: z - 3,
  });
  assert.ok(vclose(shift(bounds!.min), min, 1e-12));
  assert.ok(vclose(shift(bounds!.max), max, 1e-12));
}

/** The bounds of a form that is only drawn. */
function drawn({ solids, drawn: geometry }: IModelForm): IModelBounds | null {
  assert.equal(solids.length, 0);
  return measureModelBounds({
    solids: [],
    drawn: [[geometry!, MODEL_ORIGIN]],
  });
}

describe("measureModelBounds", (): void => {
  it("bounds a leaning box, ball, post and rounded post exactly", (): void => {
    for (const [solid, x, y, z] of [
      [
        createModelPrimitive({ type: "box", width: 1, height: 2, depth: 3 }),
        0.5 * COS + SIN,
        0.5 * SIN + COS,
        1.5,
      ],
      [createModelPrimitive({ type: "sphere", radius: 0.3 }), 0.3, 0.3, 0.3],
      [
        createModelPrimitive({ type: "cylinder", radius: 0.3, height: 2 }),
        SIN + 0.3 * COS,
        COS + 0.3 * SIN,
        0.3,
      ],
      [
        createModelPrimitive({ type: "capsule", radius: 0.3, height: 2 }),
        SIN + 0.3,
        COS + 0.3,
        0.3,
      ],
    ] as const)
      expectBounds(solid, { x: -x, y: -y, z: -z }, { x, y, z });
  });

  it("bounds a leaning cone by its tip and the rim of its base", (): void => {
    expectBounds(
      createModelPrimitive({ type: "cone", radius: 0.3, height: 2 }),
      { x: -SIN - 0.3 * COS, y: -COS, z: -0.3 },
      { x: SIN, y: COS + 0.3 * SIN, z: 0.3 },
    );
  });

  it("bounds a leaning cell by its corners", (): void => {
    expectBounds(
      createModelCell([
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ]),
      { x: -SIN, y: 0, z: 0 },
      { x: COS, y: COS, z: 1 },
    );
  });

  it("spans several solids and has none without a shape", (): void => {
    const ball: IModelSolid = createModelPrimitive({
      type: "sphere",
      radius: 1,
    });
    const { min, max } = measureModelBounds({
      solids: [
        [ball, MODEL_ORIGIN],
        [ball, { ...MODEL_ORIGIN, position: { x: 5, y: 0, z: -2 } }],
      ],
      drawn: [],
    })!;
    assert.deepEqual(min, { x: -1, y: -1, z: -3 });
    assert.deepEqual(max, { x: 6, y: 1, z: 1 });
    assert.equal(measureModelBounds({ solids: [], drawn: [] }), null);
  });

  it("bounds a turned profile by its greatest radius and its height", (): void => {
    const { min, max } = drawn(
      formModelRevolution({
        type: "revolution",
        profile: [
          { x: 0.1, y: 0 },
          { x: 0.5, y: 1 },
          { x: 0.2, y: 3 },
        ],
        segments: 8,
      }),
    )!;
    assert.ok(vclose(min, { x: -0.5, y: 0, z: -0.5 }, 1e-12));
    assert.ok(vclose(max, { x: 0.5, y: 3, z: 0.5 }, 1e-12));
  });

  it("bounds a straight rail by its section and its length", (): void => {
    const form: IModelForm = formModelSweep({
      type: "sweep",
      sweep: {
        spine: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: 0, z: 2 },
          ],
          normal: { x: 0, y: 1, z: 0 },
        },
        stations: [
          {
            at: 0,
            section: {
              type: "polygon",
              points: [
                { x: -0.1, y: -0.1 },
                { x: 0.1, y: -0.1 },
                { x: 0.1, y: 0.1 },
                { x: -0.1, y: 0.1 },
              ],
            },
          },
        ],
        correspondence: "parameter",
      },
    });
    const { min, max } = drawn(form)!;
    assert.ok(vclose(min, { x: -0.1, y: -0.1, z: 0 }, 1e-12));
    assert.ok(vclose(max, { x: 0.1, y: 0.1, z: 2 }, 1e-12));
  });
});
