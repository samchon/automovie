import { AutoMovieEngineSolidVector as Vector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionSplitCompose as C } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionSplitCompose";

/**
 * A profiled split with an arched host continues the host's normal curvature at
 * both forks and gives the two median bands one local shape. Its arc reads the
 * host curvature in the turned ribbon direction.
 */
export function test_engine_geometry_split_host_arch_profile(): void {
  const start = -Math.PI / 2;
  const real = C.realize({
    ...C.split({
      lean: 0,
      compose: null,
      host: C.roomy(),
      two: true,
      profile: {
        knots: [
          { alongM: 0.008, depthM: 0.0018 },
          { alongM: 0.016, depthM: 0.002 },
        ],
        corner: 0.6,
      },
    }),
    count: 32,
    seam: { startPhaseRad: start, endPhaseRad: Math.PI / 2 },
    hostCut: { originPhase: start, riseMetres: 0.002 },
  });
  TestValidator.equals("profiled arch diagnostics", real.diagnostics, []);
  const trunk = real.surfaces.find(({ name }) => name === "trunk")!;
  const a = real.surfaces.find(({ name }) => name === "band.f.0")!;
  const b = real.surfaces.find(({ name }) => name === "band.f.2")!;
  const step = 1e-5;
  for (const [clock, otherClock, phase] of [
    [2 * Math.PI - step, Math.PI + step, start],
    [Math.PI + step, 2 * Math.PI - step, Math.PI / 2],
  ] as const) {
    const first = a.jet(0, clock);
    const second = b.jet(0, otherClock);
    const host = trunk.jet(30, phase);
    const hostNormal = Vector.unit(Vector.cross(host.u, host.v))!;
    const tangent = Vector.unit(first.v)!;
    const across = Vector.cross(hostNormal, tangent);
    TestValidator.predicate(
      "two bands read the same unit tangent plane on the median seam",
      Vector.norm(
        Vector.cross(
          Vector.unit(Vector.cross(first.u, first.v))!,
          Vector.unit(Vector.cross(second.u, second.v))!,
        ),
      ) < 1e-5,
    );
    for (const direction of [tangent, across]) {
      const expected = normalCurvature(host, hostNormal, direction);
      TestValidator.predicate(
        "both bands tend to the host's normal curvature at the fork",
        Math.abs(normalCurvature(first, hostNormal, direction) - expected) <
          1e-4 &&
          Math.abs(normalCurvature(second, hostNormal, direction) - expected) <
            1e-4,
      );
    }
  }
  for (const clock of [0.23, 0.34, Math.PI - 0.34, Math.PI - 0.23]) {
    const host = trunk.jet(30 - 2 * Math.sin(clock) ** 4, start + clock);
    const band = a.jet(0, clock);
    const normal = Vector.unit(Vector.cross(host.u, host.v))!;
    const across = Vector.unit(band.u)!;
    TestValidator.predicate(
      "the turned ribbon keeps its host's normal curvature along the arc",
      Math.abs(
        normalCurvature(band, normal, across) -
          normalCurvature(host, normal, across),
      ) < 1e-3,
    );
  }
}

function normalCurvature(
  j: IAutoMovieSolidSurface.IJet,
  normal: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
): number {
  const mixed: number = Vector.dot(j.u, j.v);
  const [a, b] = Vector.solve2(
    Vector.dot(j.u, j.u),
    mixed,
    mixed,
    Vector.dot(j.v, j.v),
    [Vector.dot(j.u, direction), Vector.dot(j.v, direction)],
  )!;
  return Vector.dot(
    normal,
    Vector.combine([
      [a * a, j.uu],
      [2 * a * b, j.uv],
      [b * b, j.vv],
    ]),
  );
}
