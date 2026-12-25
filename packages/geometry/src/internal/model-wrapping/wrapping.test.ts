import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShape, IAutoMovieModelShapeDrape, IAutoMovieModelShapeStrap,
  IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureHullDistance2D } from "../convex-hull/hullQueries/measureHullDistance2D";
import { modelForms } from "../model-form/modelForms";
import type { IModelInput } from "../model-runtime/IModelInput";
import { modelResult } from "../model-runtime/modelResult";
import { placeModel } from "../model-runtime/placeModel";
import { rotateVector } from "../rotation/quaternion";
import { boxCorners } from "../vectors/vector3";

// Construct endpoints from known contacts and check both windings. The
// square section allows exact metre coordinates before frame rotations.
const corners: IAutoMovieVector3[] = boxCorners({ x: -1, y: -1, z: -1 }, { x: 1, y: 1, z: 1 });
const block: IAutoMovieModelShape = { type: "convex", points: corners };
type PlaneStrap = IAutoMovieModelShapeStrap.IBase & IAutoMovieModelShapeStrap.IInPlane & IAutoMovieModelShapeStrap.IRound;
const strap: PlaneStrap = {
  type: "strap", round: "support", plane: { part: null }, toward: { x: 0, y: 0, z: 1 },
  radius: 0.125, gap: 0.125, segments: 4,
  from: { part: null, offset: { x: -0.75, y: 3 } },
  to: { part: null, offset: { x: 0.75, y: -2 } },
};
const pad: IAutoMovieModelShapeDrape = {
  type: "drape", round: "support", plane: { part: null }, out: { x: 0, y: 0, z: 1 },
  toward: { x: 1, y: 0, z: 0 }, length: 3, width: 1, thickness: 0.25, segments: 6,
};

function layout(
  shape: IAutoMovieModelShapeStrap | IAutoMovieModelShapeDrape,
  support: IAutoMovieModelShape = block,
): ReturnType<typeof modelResult<ReturnType<typeof placeModel>>> {
  const input: IModelInput = {
    id: "fit", name: "fit", family: "fit", dimensions: {}, stands: false, physics: null,
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "wrap", shape }, { id: "support", shape: support }],
    connections: [], joints: [], sites: [], lines: [], images: [], materials: [], fragments: [],
  };
  return modelResult("model.assembly", (issues) => placeModel(input, (form, physical, index) =>
    issues.take(modelForms({ shape: form, physical }), ["parts", index, "shape"]), issues));
}

function placed(
  shape: IAutoMovieModelShapeStrap | IAutoMovieModelShapeDrape,
  support?: IAutoMovieModelShape,
): ReturnType<typeof placeModel> {
  const result = layout(shape, support);
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  return result.value;
}

function end(
  model: ReturnType<typeof placeModel>, feature: number, y: "min" | "max",
): IAutoMovieVector3 {
  return model.anchor({ part: { path: ["wrap"], feature }, align: { y } }).translation;
}

test("interior anchors reach the nearest offset face and adjacent centrelines meet", (): void => {
  for (const sign of [-1, 1]) {
    const model = placed({ ...strap, toward: { x: 0, y: 0, z: sign } });
    const contacts: IAutoMovieVector3[] = [
      { x: -1.25, y: 0, z: 0 }, { x: -1.25, y: 0, z: sign * 1.25 },
      { x: 0, y: 0, z: sign * 1.25 }, { x: 1.25, y: 0, z: sign * 1.25 },
      { x: 1.25, y: 0, z: 0 },
    ];
    for (let i: number = 0; i < 4; ++i) {
      assert.ok(vclose(end(model, i, "min"), contacts[i]!, 1e-12));
      assert.ok(vclose(end(model, i, "max"), contacts[i + 1]!, 1e-12));
    }
    assert.throws(() => end(model, 4, "min"), /feature/);
  }
});

test("a free run leaves at the last tangent, with clearance across every whole segment", (): void => {
  const leather: PlaneStrap = {
    ...strap, segments: 6, from: { part: null, offset: { x: -2 } },
    to: { part: null, offset: { x: 2 } },
  };
  const loose = placed({ ...leather, loose: true });
  const fastened = placed(leather);
  assert.ok(vclose(end(fastened, 5, "max"), { x: 2, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(end(loose, 5, "max"), { x: 1.25, y: 0, z: 1.25 }, 1e-12));
  const square: IAutoMovieVector3[] = [corners[0]!, corners[4]!, corners[5]!, corners[1]!];
  for (const model of [loose, fastened]) {
    let previous: IAutoMovieVector3 = { x: -2, y: 0, z: 0 };
    for (let i: number = 0; i < 6; ++i) {
      const a: IAutoMovieVector3 = end(model, i, "min");
      const b: IAutoMovieVector3 = end(model, i, "max");
      assert.ok(vclose(previous, a, 1e-12));
      assert.ok(measureHullDistance2D([a, b], square) >= 0.25 - 1e-12);
      previous = b;
    }
  }
});

test("the side distinguishes a straight span and a major wrap without retaining other reads", (): void => {
  const span: PlaneStrap = {
    ...strap, segments: 6, from: { part: null, offset: { x: -0.5, z: 2 } },
    to: { part: null, offset: { x: 0.5, z: 2 } },
  };
  const short = placed(span);
  const long = placed({ ...span, toward: { x: 0, y: 0, z: -1 } });
  assert.ok(end(long, 2, "max").z <= -1.25 + 1e-12);
  // Straight past the part it has no last contact. That is told, and it is drawn to its end.
  const free = layout({ ...span, loose: true });
  assert.deepEqual(!free.success && free.errors.map(({ kind }) => kind), ["missed"]);
  assert.ok(vclose(end(free.value!, 5, "max"), { x: 0.5, y: 0, z: 2 }, 1e-12));
  for (const model of [short, placed(span)])
    assert.ok(vclose(end(model, 2, "max"), { x: 0, y: 0, z: 2 }, 1e-12));
});

test("a free strap straight along a face ends at its far edge", (): void => {
  const model = placed({
    ...strap, loose: true, segments: 1,
    from: { part: null, offset: { x: -2, z: 1.25 } },
    to: { part: null, offset: { x: 2, z: 1.25 } },
  });
  assert.ok(vclose(end(model, 0, "max"), { x: 1.25, y: 0, z: 1.25 }, 1e-12));
});

test("mirrored pad features expose the load face at the middle station", (): void => {
  for (const sign of [-1, 1]) {
    const model = placed({ ...pad, toward: { x: sign, y: 0, z: 0 } });
    const load: IAutoMovieTransform = model.anchor({
      part: { path: ["wrap"], feature: 3 }, align: { x: "min", y: "max" },
    });
    assert.ok(vclose(load.translation, { x: sign * 1.25, y: 0, z: 0.5 }, 1e-12));
    assert.ok(vclose(rotateVector(load.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: -1 }, 1e-12));
    assert.ok(vclose(rotateVector(load.rotation, { x: 0, y: 1, z: 0 }), { x: sign, y: 0, z: 0 }, 1e-12));
  }
});

test("a sloping flank supports the pad across its full width", (): void => {
  const support: IAutoMovieModelShape = {
    type: "convex", points: corners.map(({ x, y, z }) => ({ x, y, z: z + y })),
  };
  const model = placed({ ...pad, length: 1, segments: 1 }, support);
  const inner: IAutoMovieVector3 = end(model, 0, "min");
  assert.ok(vclose(inner, { x: 0.5, y: 0, z: 1.5 }, 1e-12));
});

test("a transverse cut follows a translated oval with domed ends", (): void => {
  const model = placed({
    ...pad, plane: { part: null, offset: { z: 3 }, facing: { out: { x: 0, y: 0, z: 1 } } },
    out: { x: 0, y: 1, z: 0 }, length: 1,
  }, {
    type: "oval", across: 1, along: 1, sides: 32, latitudes: 4, start: 1, end: 1,
    from: { part: null, offset: { x: 2, z: 1 } }, to: { part: null, offset: { x: 2, z: 4 } },
  });
  const inner: IAutoMovieVector3 = end(model, 3, "min");
  assert.ok(inner.x > 2 && inner.y > 0 && nclose(inner.z, 3, 1e-12));
  assert.ok(Math.hypot(inner.x - 2, inner.y) >= Math.cos(Math.PI / 32) - 1e-12);
});

test("a wrap without a support, a section or a run has nothing to draw and is left out", (): void => {
  const invalid: (IAutoMovieModelShapeStrap | IAutoMovieModelShapeDrape)[] = [
    { ...strap, round: "missing" }, { ...strap, round: "wrap" }, { ...strap, radius: 0 },
    { ...pad, plane: { part: null, offset: { y: 2 } } }, { ...pad, width: 0 }, { ...pad, thickness: 0 },
    { ...pad, length: Number.MIN_VALUE }, { ...pad, length: 8, segments: 1 },
  ];
  for (const shape of invalid) {
    const result = layout(shape);
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments.slice(0, 2), ["parts", 0]);
    assert.deepEqual([...result.value!.placed.keys()], ["support"]);
  }
});

test("a wrap that states what cannot be is drawn with the finding beside it", (): void => {
  const stated: [IAutoMovieModelShapeStrap | IAutoMovieModelShapeDrape, string, string, number][] = [
    [{ ...strap, gap: -1 }, "gap", "range", 4],
    [{ ...strap, segments: 0 }, "segments", "range", 1],
    [{ ...strap, segments: 3.5 }, "segments", "range", 3],
    [{ ...strap, toward: { x: 0, y: 1, z: 0 } }, "toward", "undecided", 4],
    [{ ...pad, toward: pad.out }, "toward", "undecided", 6],
    [{ ...pad, length: 9 }, "length", "range", 6],
  ];
  for (const [shape, field, kind, bars] of stated) {
    const result = layout(shape);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => [error.kind, error.segments]), [[kind, ["parts", 0, "shape", field]]]);
    assert.equal(result.value!.placed.get("wrap")!.forms.length, bars);
  }
});

test("a strap whose ends are at one place goes round once", (): void => {
  const model = placed({ ...strap, to: strap.from, segments: 8 });
  // The square of 1.25 to a side is 10 round, and each bar an eighth of it.
  const start: IAutoMovieVector3 = { x: -1.25, y: 0, z: 0 };
  assert.ok(vclose(end(model, 0, "min"), start, 1e-12) && vclose(end(model, 7, "max"), start, 1e-12));
  assert.ok(vclose(end(model, 3, "max"), { x: 1.25, y: 0, z: 0 }, 1e-12));
});

test("a flat strap round a part shows its outer side and keeps its space over its width", (): void => {
  const { radius: _radius, ...way } = strap;
  const leaning: IAutoMovieModelShape = { type: "convex", points: corners.map(({ x, y, z }) => ({ x, y, z: z + y / 2 })) };
  // The way is 1.5, 2.5 and 1.5 long, so the fifth of eleven bars lies on the middle side.
  const model = placed({ ...way, width: 1, thickness: 0.25, segments: 11 }, leaning);
  // Within 0.5 of the plane the leaning face reaches z = 1.25, and the strap starts 0.125 beyond it.
  assert.ok(nclose(end(model, 4, "min").z, 1.375, 1e-12) && nclose(end(model, 4, "max").z, 1.625, 1e-12));
});

test("a wrap round several solids and round a hollow one is spanned across the hollows", (): void => {
  const tube: IAutoMovieModelShape = { type: "tube", segments: 4,
    stations: [{ y: -1, outer: 2, inner: 1 }, { y: 1, outer: 2, inner: 1 }] };
  const wide = placed({ ...strap, from: { part: null, offset: { x: -4 } }, to: { part: null, offset: { x: 4 } } }, tube);
  for (let i: number = 0; i < 4; ++i) {
    const { x, z } = end(wide, i, "max");
    assert.ok(Math.hypot(x, z) >= Math.SQRT2, `bar ${i} stays out of the wall`);
  }
  assert.equal(placed(pad, { type: "sphere", radius: 1 }).placed.get("wrap")!.forms.length, 6);
});

test("subdivision can exceed a repeat count and refuses station array overflow before expansion", (): void => {
  for (const shape of [strap, pad]) {
    for (const segments of [0xffffffff, 0x100000000])
      assert.ok(!layout({ ...shape, segments }).success);
    const model = placed({ ...shape, segments: 10001 });
    const last: IAutoMovieVector3 = end(model, 10000, "max");
    if (shape.type === "strap") assert.ok(vclose(last, { x: 1.25, y: 0, z: 0 }, 1e-12));
    else assert.ok(nclose(last.x, 1.25, 1e-12));
  }
});

test("mirrored straps terminating at symmetric equator vertices of a domed oval stay mirror-symmetric", (): void => {
  const oval: IAutoMovieModelShape = {
    type: "oval",
    across: 0.27,
    along: 0.37,
    sides: 64,
    latitudes: 8,
    start: 0.37,
    end: 0.37,
    from: { part: null, offset: { z: -0.5 } },
    to: { part: null, offset: { z: 0.5 } },
  };
  const make = (sign: 1 | -1) =>
    placed(
      {
        type: "strap",
        round: "support",
        plane: { part: null, offset: { z: -0.25 }, facing: { out: { x: 0, y: 0, z: 1 } } },
        toward: { x: sign, y: 0, z: 0 },
        from: {
          part: "support",
          cast: {
            from: { part: null, offset: { x: sign * 0.15, y: 0.5, z: -0.25 } },
            toward: { x: 0, y: -1, z: 0 },
          },
        },
        to: {
          part: "support",
          align: { x: sign > 0 ? "max" : "min", y: "max" },
          axes: "model",
          offset: { z: -0.25 - 0.5 },
        },
        radius: 0.02,
        segments: 8,
      },
      oval,
    );
  const left = make(1);
  const right = make(-1);
  for (let i: number = 0; i < 8; ++i) {
    for (const which of ["min", "max"] as const) {
      const a: IAutoMovieVector3 = end(left, i, which);
      const b: IAutoMovieVector3 = end(right, i, which);
      assert.ok(nclose(a.x, -b.x, 1e-12), `bar ${i} ${which} x: ${a.x} vs ${-b.x}`);
      assert.ok(nclose(a.y, b.y, 1e-12), `bar ${i} ${which} y: ${a.y} vs ${b.y}`);
      assert.ok(nclose(a.z, b.z, 1e-12), `bar ${i} ${which} z: ${a.z} vs ${b.z}`);
    }
  }
});
