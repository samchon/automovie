import { AutoMovieEngineWind } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

export function test_engine_physics_wind_prepare(): void {
  const mean: IAutoMovieVector3 = { x: 3, y: 0, z: -4 };
  const point: IAutoMovieVector3 = { x: 12, y: 2, z: -4 };
  const gusts: IAutoMovieWind.IGusts = {
    seed: "still",
    intensity: 0,
    length: 5,
  };
  const steady = AutoMovieEngineWind.prepare({ mean, gusts });
  if (!steady.success) throw new Error(steady.fix);
  mean.x = 0;
  steady.value.at(point, 3).z = 0;
  const velocity: IAutoMovieVector3 = { x: 3, y: 0, z: -4 };
  const tolerance: number = 1e-12;
  const field = (seed: string) => {
    const prepared = AutoMovieEngineWind.prepare({
      mean: velocity,
      gusts: { ...gusts, intensity: 0.25, seed },
    });
    if (!prepared.success) throw new Error(prepared.fix);
    return prepared.value;
  };
  const gusting = field("north");
  const first = gusting.at(point, 0);
  assert.ok(
    () => vclose(gusting.at({ x: 15, y: 2, z: -8 }, 1), first, tolerance) &&
    vclose(field("north").at(point, 0), first, tolerance) &&
    !vclose(field("south").at(point, 0), first, tolerance) &&
    !vclose(gusting.at(point, 1), first, tolerance) &&
    Math.hypot(first.x, first.y, first.z) <= gusting.peak,
    "the same gust travels three metres east and four metres backward per second",
  );
  assert.ok(
    () => nclose(steady.value.peak, 5, tolerance) &&
    vclose(steady.value.at({ x: 0, y: 8, z: 2 }, 10), velocity, tolerance) &&
    vclose(steady.value.at(point, 0), velocity, tolerance),
    "uniform field snapshot",
  );

  const shear: IAutoMovieWind.IShear = { height: 2, exponent: 0.5 };
  const varying = AutoMovieEngineWind.prepare({ mean: velocity, shear });
  if (!varying.success) throw new Error(varying.fix);
  const calm: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  assert.ok(
    () => varying.value.peak === Infinity &&
    vclose(varying.value.at(point, 0), velocity, tolerance) &&
    vclose(varying.value.at({ ...point, y: 8 }, 2), { x: 6, y: 0, z: -8 }, tolerance) &&
    vclose(varying.value.at({ ...point, y: 0 }, 1), calm, tolerance) &&
    vclose(varying.value.at({ ...point, y: -2 }, 1), calm, tolerance),
    "square-root shear",
  );
  const zero = AutoMovieEngineWind.prepare({
    mean: calm,
    shear,
    gusts: { ...gusts, intensity: 0.2 },
  });
  const uniform = AutoMovieEngineWind.prepare({
    mean: velocity,
    shear: { ...shear, exponent: 0 },
  });
  assert.ok(
    () => zero.success &&
    zero.value.peak === 0 &&
    vclose(zero.value.at(point, 0), calm, tolerance) &&
    uniform.success &&
    nclose(uniform.value.peak, 5, tolerance) &&
    vclose(uniform.value.at({ ...point, y: 0 }, 0), velocity, tolerance),
    "calm and uniform speed bounds",
  );

  for (const [params, axis] of [
    [{ mean: { x: Infinity, y: 0, z: 0 } }, "mean"],
    [{ gusts: { ...gusts, intensity: -1 } }, "gusts.intensity"],
    [{ gusts: { ...gusts, length: 0 } }, "gusts.length"],
    [{ shear: { ...shear, height: 0 } }, "shear.height"],
    [{ shear: { ...shear, exponent: -1 } }, "shear.exponent"],
  ] satisfies [Partial<IAutoMovieWind>, string][]) {
    const rejected = AutoMovieEngineWind.prepare({ mean: velocity, ...params });
    assert.ok(
      () => !rejected.success &&
    rejected.type === "gusts" &&
    rejected.axis === axis,
      axis,
    );
  }
}
