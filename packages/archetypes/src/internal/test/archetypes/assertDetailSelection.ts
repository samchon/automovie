import type {
  IAutoMovieGeometry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { assertArchetypeDetail } from "./assertArchetypeDetail";
import { readPartDetailPair } from "./readPartDetailPair";
import { separateModelDrawings } from "./separateModelDrawings";

type DetailOptions = Pick<IAutoMoviePartUse, "detail">;
type Specimen = IAutoMovieModelDeclaration | IAutoMoviePart | IAutoMoviePartUse | IAutoMoviePartModel;

/** Exercise a dynamically supplied option and inspect the selected rigid piece. */
export function assertDetailSelection(
  make: (options: DetailOptions) => Specimen,
  target: string,
  states: readonly IAutoMovieModelReader.IState[],
): ReturnType<typeof assertArchetypeDetail> {
  const original = make({});
  const low = make({ detail: "low" });
  const high = make({ detail: "high" });
  const pair = compare(original, low, high, states);
  try {
    const { base, detailed, shows } = pair;
    assert.ok(detailed.some(({ name }) => shows(target, name)), target);
    const drawn = [target, ...pair.names];
    // A surface over several cells has no single cell to match end for end.
    const whole = new Set(detailed.filter((part, i) => part.material !== base[i]!.material).map(({ name }) => name));
    for (const [i, part] of detailed.entries()) {
      const source = base[i]!;
      assert.equal(source.id, part.id);
      if (whole.has(part.name)) continue;
      if (!drawn.some((name) => shows(name, part.name))) continue;
      assert.ok(part.geometry.type === "mesh", part.id);
      assert.notDeepEqual(part.geometry, source.geometry, part.id);
      const before = ends(source.geometry);
      const after = ends(part.geometry);
      for (const [side, y] of before.entries())
        assert.ok(Math.abs(y - after[side]!) <= 64 * Number.EPSILON * Math.max(1, Math.abs(y)),
          `${part.id} end ${side}: ${after[side]} vs ${y}`);
    }
    return pair;
  } finally {
    if ("fixture" in pair) pair.fixture.close();
  }
}

function compare(
  original: Specimen,
  low: Specimen,
  high: Specimen,
  states: readonly IAutoMovieModelReader.IState[],
): ReturnType<typeof assertArchetypeDetail> | ReturnType<typeof readPartDetailPair> {
  if (isModel(original)) {
    assert.ok(isModel(low) && isModel(high));
    assert.ok(!Object.hasOwn(low.draw.fixed ?? {}, "detail"), "detail leaked into dimensions");
    assert.deepEqual(low, original);
    const { drawings, physical } = separateModelDrawings(high);
    assert.deepEqual(physical, original);
    assert.ok(drawings.length, "high detail needs a drawing");
    return assertArchetypeDetail(low, high, states);
  }
  assert.ok(!isModel(low) && !isModel(high));
  return readPartDetailPair(original, low, high, states);
}

function isModel(value: Specimen): value is IAutoMovieModelDeclaration {
  return "type" in value && value.type === "model";
}

/** Local shaft ends, including the hemispheres of a round strut. */
function ends(geometry: IAutoMovieGeometry): [number, number] {
  if (geometry.type === "mesh") {
    let low: number = Infinity;
    let high: number = -Infinity;
    const { positions } = geometry.mesh;
    for (let i = 1; i < positions.length; i += 3) {
      low = Math.min(low, positions[i]!);
      high = Math.max(high, positions[i]!);
    }
    return [low, high];
  }
  assert.ok(geometry.type === "primitive");
  const { shape } = geometry;
  assert.ok(shape.type !== "plane");
  const half = shape.type === "sphere" ? shape.radius
    : shape.type === "capsule" ? shape.height / 2 + shape.radius : shape.height / 2;
  return [-half, half];
}
