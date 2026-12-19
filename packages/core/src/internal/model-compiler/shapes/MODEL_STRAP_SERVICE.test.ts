import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeDrape,
  IAutoMovieModelShapeStrap,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { MODEL_DRAPE_SERVICE } from "./MODEL_DRAPE_SERVICE";
import { MODEL_STRAP_SERVICE } from "./MODEL_STRAP_SERVICE";
import { createModelCell } from "./createModelCell";

/** The height of the box's middle, half its breadth and half its height. */
const AXIS: number = 1;
const HALF: IAutoMovieVector3 = { x: 0.3, y: 0.4, z: 1 };

/** One box standing in the model, long along Z. */
function trunk(): IModelContext {
  const context = createModelContext(
    {
      name: "horse",
      dimensions: { family: "horse", values: {}, choices: {}, bands: {}, figures: {}, units: {} },
      parts: [{ id: "trunk", shape: { type: "box", width: 2 * HALF.x, height: 2 * HALF.y, depth: 2 * HALF.z } }],
      connections: [],
      physics: null,
    },
    new ModelFormCache(),
  );
  const member = context.members.get("trunk")!;
  member.form = {
    solids: [createModelCell([-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) =>
      ({ x: x * HALF.x, y: y * HALF.y, z: z * HALF.z })))))],
    drawn: null,
    surface: null,
    nested: null,
  };
  member.frame = { position: { x: 0, y: AXIS, z: 0 }, rotation: MODEL_ORIGIN.rotation };
  return context;
}

/** Points of a laid part's solids in the model, given in each solid's frame. */
function read(
  { form, frame }: IModelLaidService.ILaid,
  of: (solid: number) => IAutoMovieVector3,
): IAutoMovieVector3[] {
  return form.solids.map(({ local }, i) =>
    prepareCompose(frame)(prepareCompose(local)({ position: of(i), rotation: MODEL_ORIGIN.rotation })).position);
}
const size = (laid: IModelLaidService.ILaid, i: number): { width: number; height: number; depth: number } => {
  const { geometry } = laid.form.solids[i]!;
  assert.ok(geometry.type === "primitive");
  return geometry.shape as { width: number; height: number; depth: number };
};
const plane = { part: null, offset: { x: 0, y: 0.2, z: 0.5 }, facing: { out: { x: 0, y: 0, z: 1 } } } as const;

describe("MODEL_STRAP_SERVICE", () => {
  const strap = (more: Partial<IAutoMovieModelShapeStrap> = {}): IModelLaidService.ILaid =>
    MODEL_STRAP_SERVICE.lay(trunk(), undefined as unknown as IModelMember, {
      type: "strap", round: "trunk", plane, toward: { x: 0, y: -1, z: 0 },
      from: { part: null, offset: { x: 0.6, y: 1.6, z: 0 } },
      to: { part: null, offset: { x: -0.6, y: 1.6, z: 0 } },
      radius: 0.01, segments: 200, ...more,
    });

  it("runs from end to end under the part, its radius and gap away", () => {
    const laid = strap({ gap: 0.04 });
    const half = (i: number): number => size(laid, i).height / 2;
    const starts = read(laid, (i) => ({ x: 0, y: -half(i), z: 0 }));
    const ends = read(laid, (i) => ({ x: 0, y: half(i), z: 0 }));
    assert.ok(vclose(starts[0]!, { x: 0.6, y: 1.6, z: 0.5 }, 1e-12));
    assert.ok(vclose(ends.at(-1)!, { x: -0.6, y: 1.6, z: 0.5 }, 1e-12));
    for (let i: number = 1; i < starts.length; ++i) assert.ok(vclose(starts[i]!, ends[i - 1]!, 1e-12));
    // Under the belly it lies its radius and its gap below the box.
    const under = starts.filter(({ x }) => Math.abs(x) < 0.25);
    assert.ok(under.length > 10);
    assert.ok(under.every(({ y, z }) => nclose(y, AXIS - HALF.y - 0.05, 1e-12) && nclose(z, 0.5, 1e-12)));
  });

  it("ends a loose strap at its last touch", () => {
    const laid = strap({ loose: true });
    const end = read(laid, (i) => ({ x: 0, y: size(laid, i).height / 2, z: 0 })).at(-1)!;
    assert.ok(nclose(Math.hypot(Math.max(0, Math.abs(end.x) - HALF.x), Math.max(0, Math.abs(end.y - AXIS) - HALF.y)), 0.01, 1e-12));
    assert.ok(end.x < 0);
    assert.throws(() => strap({ loose: true, toward: { x: 0, y: 1, z: 0 } }), /never touches/);
  });

  it("refuses a plane beside the part, a flat radius and no segments", () => {
    assert.throws(() => strap({ plane: { ...plane, offset: { x: 0, y: 0, z: 2 } } }), /does not cut/);
    assert.throws(() => strap({ radius: 0 }), /not a positive/);
    assert.throws(() => strap({ gap: -1 }), /no length/);
    assert.throws(() => strap({ segments: 0.5 }), /whole number/);
  });
});

describe("MODEL_DRAPE_SERVICE", () => {
  const drape = (more: Partial<IAutoMovieModelShapeDrape> = {}): IModelLaidService.ILaid =>
    MODEL_DRAPE_SERVICE.lay(trunk(), undefined as unknown as IModelMember, {
      type: "drape", round: "trunk", plane, out: { x: 0, y: 1, z: 0 }, toward: { x: 1, y: 0, z: 0 },
      length: 0.6, width: 0.4, thickness: 0.02, segments: 60, ...more,
    });

  it("lies on the part from its top down one side, for its length", () => {
    for (const sign of [1, -1]) {
      const laid = drape({ toward: { x: sign, y: 0, z: 0 } });
      const under = read(laid, () => ({ x: 0, y: -0.01, z: 0 }));
      // Away from the edge each box touches the surface below it.
      for (const { x, y, z } of under) {
        assert.ok(nclose(z, 0.5, 1e-12));
        if (sign * x < HALF.x - 0.02) assert.ok(nclose(y, AXIS + HALF.y, 1e-12));
        if (y < AXIS + HALF.y - 0.02) assert.ok(nclose(sign * x, HALF.x, 1e-12));
      }
      const starts = read(laid, (i) => ({ x: -size(laid, i).width / 2, y: 0, z: 0 }));
      assert.ok(vclose(starts[0]!, { x: 0, y: AXIS + HALF.y + 0.01, z: 0.5 }, 1e-12));
      // Half the breadth lies on top, so the rest hangs down the side.
      const ends = read(laid, (i) => ({ x: size(laid, i).width / 2, y: 0, z: 0 }));
      assert.ok(vclose(ends.at(-1)!, { x: sign * (HALF.x + 0.01), y: AXIS + HALF.y - 0.3, z: 0.5 }, 1e-12));
      assert.ok(laid.form.solids.every((_, i) => size(laid, i).height === 0.02 && size(laid, i).depth === 0.4));
    }
  });

  it("reaches once round and no farther, and needs a side", () => {
    const once: number = 4 * (HALF.x + HALF.y);
    assert.equal(drape({ length: once - 1e-9 }).form.solids.length, 60);
    assert.throws(() => drape({ length: once + 0.01 }), /does not lie within/);
    assert.throws(() => drape({ toward: { x: 0, y: -1, z: 0 } }), /along the way it starts/);
    assert.throws(() => drape({ thickness: 0 }), /not a positive/);
  });
});
