import {
  AutoMovieEngineSolidBody,
  AutoMovieEngineSolidRail,
  AutoMovieEngineSolidRailSolve,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidBody,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidRail,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("solid rails", () => {
  test("places rail offsets consistently under lean and rigidly shifted chart coordinates", (): void => {
    const CHORD: number = 2;
    const zero: AutoMovieVector3Tuple = [0, 0, 0];
    function plane(
      name: string,
      along: AutoMovieVector3Tuple,
      across: AutoMovieVector3Tuple,
    ): IAutoMovieSolidSurface {
      return {
        name,
        orientation: 1,
        domain: [-100, 100],
        jet: (s: number, t: number): IAutoMovieSolidSurface.IJet => ({
          p: [0, 1, 2].map(
            (k: number): number => s * along[k]! + t * across[k]!,
          ) as AutoMovieVector3Tuple,
          u: along,
          v: across,
          uu: zero,
          uv: zero,
          vv: zero,
        }),
      };
    }
    const host: IAutoMovieSolidAtlas = {
      name: "host",
      faces: [plane("host", [1, 0, 0], [0, 1, 0])],
      kept: (): boolean => true,
    } as unknown as IAutoMovieSolidAtlas;
    function lean(
      degrees: number,
      mode: IAutoMovieSolidRail.Mode,
      share?: number,
    ): number {
      const a: number = (degrees * Math.PI) / 180;
      const point: IAutoMovieSolidIntersection.IPoint = {
        t: 0,
        s: 0,
        phi: 0,
        y: 0,
        theta: 0,
        face: 0,
        point: zero,
        tangent: [1, 0, 0],
        rate: [Math.sin(a), Math.cos(a), 1, 0],
      } as unknown as IAutoMovieSolidIntersection.IPoint;
      const rail: IAutoMovieSolidRail.IRail | null = AutoMovieEngineSolidRail.at(
        plane(
          "part",
          [Math.sin(a), 0, Math.cos(a)],
          [Math.cos(a), 0, -Math.sin(a)],
        ),
        host,
        point,
        "outside",
        CHORD,
        CHORD,
        mode,
        undefined,
        share,
      );
      if (rail === null) throw new Error(`no ${mode} rail at ${degrees}`);
      const [x, y, z]: Readonly<AutoMovieVector3Tuple> = rail.partPoint;
      assert(
        Math.abs(Math.hypot(x, y, z) - CHORD) < 1e-9 && z > 0,
        `${mode} chord at ${degrees}`,
      );
      return (Math.atan2(x, z) * 180) / Math.PI;
    }
    for (const degrees of [0, 90])
      assert(Math.abs(lean(degrees, "lean")) < 1e-9, `square at ${degrees}`);
    for (let degrees: number = 10; degrees <= 80; degrees += 10) {
      const leant: number = lean(degrees, "lean");
      assert(leant > 1 && leant < degrees, `between at ${degrees}`);
      assert(
        Math.abs(lean(-degrees, "lean") + leant) < 1e-9,
        `odd at ${degrees}`,
      );
      assert(
        Math.abs(lean(degrees, "square")) < 1e-9,
        `square rail at ${degrees}`,
      );
      assert(
        Math.abs(lean(degrees, "station") - degrees) < 1e-9,
        `station rail at ${degrees}`,
      );
      assert(Math.abs(lean(degrees, "lean", 0)) < 1e-9, `no share at ${degrees}`);
      const half: number = lean(degrees, "lean", 0.5);
      assert(half > 0.5 && half < leant, `half a share at ${degrees}`);
    }

    const shifted: IAutoMovieSolidSurface = {
      name: "shifted part",
      orientation: 1,
      domain: [-10, 10],
      jet: (s, t) => ({
        p: [t + s * s / 10, 0, s],
        u: [s / 5, 0, 1],
        v: [1, 0, 0],
        uu: [0.2, 0, 0],
        uv: zero,
        vv: zero,
      }),
    };
    const rail = AutoMovieEngineSolidRail.at(
      shifted,
      host,
      {
        t: 0,
        s: 0,
        phi: 0,
        y: 0,
        theta: 0,
        face: 0,
        point: zero,
        tangent: [1, 0, 0],
        second: zero,
        rate: [0, 1, 1, 0],
        rate2: [0, 0, 0, 0],
        angle: Math.PI / 2,
      },
      "outside",
      CHORD,
      CHORD,
      "lean",
      undefined,
      1,
      true,
    );
    if (rail === null) throw new Error("no rail on the shifted chart");
    assert(
      Math.abs(rail.partAcross[0] - 1) < 1e-9 &&
        Math.abs(rail.partAcross[1] + CHORD / 5) < 1e-9,
      "kept direction stays parallel to +Z at the rail",
    );
  });

  test("agrees with an independent chord sagitta around the complete rail", (): void => {
    type Vec3 = [number, number, number];

    const R: number = 10;
    function g(v: number): number {
      return 5 * Math.cos(v);
    }
    const sheet: IAutoMovieSolidSurface = {
      name: "sheet",
      orientation: 1,
      domain: [-20, 20],
      period: 2 * Math.PI,
      jet: (u: number, v: number) => ({
        p: [R * Math.cos(v), u, R * Math.sin(v)],
        u: [0, 1, 0],
        v: [-R * Math.sin(v), 0, R * Math.cos(v)],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [-R * Math.cos(v), 0, -R * Math.sin(v)],
      }),
    };
    const band: IAutoMovieSolidSurface = {
      name: "band",
      orientation: 1,
      domain: [-20, 0],
      period: 2 * Math.PI,
      jet: (u: number, v: number) => ({
        p: [R * Math.cos(v), g(v) + u, R * Math.sin(v)],
        u: [0, 1, 0],
        v: [-R * Math.sin(v), -5 * Math.sin(v), R * Math.cos(v)],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [-R * Math.cos(v), -5 * Math.cos(v), -R * Math.sin(v)],
      }),
    };
    const n: number = 24;
    const phases: number[] = Array.from(
      { length: n },
      (_: unknown, k: number): number => (2 * Math.PI * k) / n,
    );
    function next(k: number): number {
      return k + 1 < n ? phases[k + 1]! : 2 * Math.PI;
    }
    const body: IAutoMovieSolidBody.IBody = AutoMovieEngineSolidBody.create(
      "sagitta",
      [
        { surface: sheet, stations: [-20, 20], phases },
        { surface: band, stations: [-20, 0], phases },
      ],
    );
    body.faces[0]!.cycles.push({
      kind: "start",
      vertices: phases.map((_: number, k: number): number => k),
      chart: phases.map((v: number): [number, number] => [g(v), v]),
      neighbours: phases.map((v: number, k: number) => ({
        face: 1,
        from: [0, v] satisfies [number, number],
        to: [0, next(k)] satisfies [number, number],
      })),
      along: g,
    });
    body.faces[1]!.cycles.push({
      kind: "end",
      vertices: phases.map((_: number, k: number): number => k),
      chart: phases.map((v: number): [number, number] => [0, v]),
      neighbours: phases.map((v: number, k: number) => ({
        face: 0,
        from: [g(v), v] satisfies [number, number],
        to: [g(next(k)), next(k)] satisfies [number, number],
      })),
    });
    const host: IAutoMovieSolidAtlas = AutoMovieEngineSolidBody.atlas(body).atlas;
    const h: number = (2 * Math.PI) / n;
    const star: number = Math.PI + h / 2;
    const chord: number = (g(Math.PI) + g(Math.PI + h)) / 2;
    const root: number = g(star) + 0.7 * (chord - g(star));
    const width: number = 0.25;

    assert(chord > root && root > g(star), "premise");

    const from: Vec3 = [R * Math.cos(star), root - width, R * Math.sin(star)];
    const m: Vec3 = [-Math.sin(star), 0, Math.cos(star)];
    const roots: { face: number; u: number }[] = [
      { face: 0, u: root },
      { face: 1, u: root - 2 * width - g(star) },
    ];
    for (const [face, u] of [
      [0, root + 0.1],
      [0, root + 0.3],
      [1, -0.1],
      [1, -0.05],
    ] satisfies [number, number][]) {
      const report: { reason: string; numbers: Record<string, number> } = {
        reason: "",
        numbers: {},
      };
      const out = AutoMovieEngineSolidRailSolve.atlas(
        host,
        face,
        [u, star],
        from,
        m,
        [0, 1, 0],
        width,
        40,
        1e-12,
        4,
        report,
      );
      assert(
        out !== null &&
          roots.some(
            (r): boolean =>
              r.face === out.face && Math.abs(out.chart[0] - r.u) <= 1e-9,
          ) &&
          Math.abs(out.chart[1] - star) <= 1e-9,
        `face ${face} u ${u} ${report.reason}`,
      );
    }
  });
});
