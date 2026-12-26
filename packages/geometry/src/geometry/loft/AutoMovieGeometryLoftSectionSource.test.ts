import { AutoMovieGeometryViewOutline } from "../surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewSection } from "../surface/AutoMovieGeometryViewSection";
import { AutoMovieGeometryConicArc } from "../curve/AutoMovieGeometryConicArc";
import { AutoMovieGeometryLoftPhaseSource } from "./AutoMovieGeometryLoftPhaseSource";
import { AutoMovieGeometryLoftSectionSource } from "./AutoMovieGeometryLoftSectionSource";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometryViewConic } from "../curve/AutoMovieGeometryViewConic";
import { AutoMovieGeometryLoftSection } from "./AutoMovieGeometryLoftSection";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { readGeometryRefusal } from "../../internal/test/engine/geometry/readGeometryRefusal";

import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { requireLoftSample } from "../../internal/test/engine/geometry/requireLoftSample";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";
import type { IAutoMovieLoftPhaseSource } from "./IAutoMovieLoftPhaseSource";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionSourceFamily } from "./IAutoMovieLoftSectionSourceFamily";
import type { IAutoMovieLoftViewRead } from "./IAutoMovieLoftViewRead";
import type { IAutoMovieViewConic } from "./IAutoMovieViewConic";
import type { IAutoMovieViewSectionField } from "./IAutoMovieViewSectionField";
import type { IAutoMovieLoftSectionPhase } from "./IAutoMovieLoftSectionPhase";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;

describe("AutoMovieGeometryLoftSectionSource.bind", (): void => {
  /**
   * A native section source bound to a chain's endpoint layers
   * (`AutoMovieGeometryLoftSectionSource.bind`) answers
   * `AutoMovieGeometryLoftSection.phase` and `.jet` with the complete generating
   * shape.
   *
   * Fixture: radius-2 circles from constant station jets. A rational quadratic
   * arc of half angle a has weight cos a and shoulder w / (1 + w). Oracle: the
   * ray at phase phi from the origin meets the circle of centre (cx, cy) at
   * radius a + b, a = cx cos + cy sin, b = sqrt(4 - cx^2 - cy^2 + a^2),
   * differentiated twice.
   *
   * Scenarios:
   *
   * 1. A plain circle, one centred at (0.2, 0.1) by its support contacts, one with a
   *    split per quarter and one with two pieces per quarter, bound to layers 0
   *    and 10 of an order-4 spline chain: at phases -0.37, 0, 0.23, pi/2, 2.31
   *    and 2 pi, the phase and the jet's p, t and tt match the oracle and each
   *    other within 1e-8 at both endpoints, for the chain and a structured clone
   *    of it.
   */
  test("a native section source bound to a chain's endpoint layers (`AutoMovieGeometryLoftSectionSource.bind`) answers `AutoMovieGeometryLoftSection.phase` and `.jet` with the complete generating shape", (): void => {
    function constant(value: number): IAutoMovieViewSectionField.IStationJet {
      return [value, 0, 0];
    }
    function circle(
      mode: "plain" | "touch" | "splits" | "pieces",
    ): IAutoMovieLoftViewRead.IJets {
      const cx: number = mode === "touch" ? 0.2 : 0;
      const cy: number = mode === "touch" ? 0.1 : 0;
      const arcs: number = mode === "splits" ? 2 : mode === "pieces" ? 3 : 1;
      const weight: number = AutoMovieGeometryMath.cos(Math.PI / (4 * arcs));
      const shoulder: number = weight / (1 + weight);
      const inputs: IAutoMovieLoftViewRead.IJets = {
        extents: [2 + cx, 2 + cy, 2 - cx, 2 - cy].map(constant),
        shoulders: [shoulder, shoulder, shoulder, shoulder].map(constant),
      };
      if (mode === "touch") inputs.touch = [cy, cx, cy, cx].map(constant);
      if (arcs === 1) return inputs;
      const quarters: IAutoMovieViewSectionField.IStationJet[][][] = [
        0, 1, 2, 3,
      ].map((q: number) =>
        Array.from({ length: arcs - 1 }, (_: unknown, j: number) => {
          const angle: number = ((q + (j + 1) / arcs) * Math.PI) / 2;
          return [
            constant(2 * AutoMovieGeometryMath.cos(angle)),
            constant(2 * AutoMovieGeometryMath.sin(angle)),
            constant(angle + Math.PI / 2),
            constant(shoulder),
          ];
        }),
      );
      if (mode === "splits") inputs.splits = quarters.map((points) => points[0]!);
      else inputs.pieces = quarters;
      return inputs;
    }
    function analytic(
      phi: number,
      cx: number,
      cy: number,
    ): IAutoMovieLoftSectionPhase {
      const c: number = AutoMovieGeometryMath.cos(phi);
      const s: number = AutoMovieGeometryMath.sin(phi);
      const a: number = cx * c + cy * s;
      const d: number = -cx * s + cy * c;
      const b: number = Math.sqrt(4 - cx * cx - cy * cy + a * a);
      const r: number = a + b;
      const r1: number = d + (a * d) / b;
      const r2: number = -a + (d * d - a * a) / b - (a * a * d * d) / (b * b * b);
      return {
        p: [r * c, r * s],
        t: [r1 * c - r * s, r1 * s + r * c],
        tt: [(r2 - r) * c - 2 * r1 * s, (r2 - r) * s + 2 * r1 * c],
      };
    }

    // 1.
    for (const mode of ["plain", "touch", "splits", "pieces"] satisfies (
      | "plain"
      | "touch"
      | "splits"
      | "pieces"
    )[]) {
      const inputs: IAutoMovieLoftViewRead.IJets = circle(mode);
      const chain: IAutoMovieLoftChain = {
        name: `captured-${mode}`,
        basis: "spline",
        order: 4,
        rule: "polar",
        samples: 16,
        layers: [0, 10].map(
          (y: number): IAutoMovieLoftChain.ILayer => ({
            y,
            coefficients: [2, 0, -2, 0, 0, 2, 0, -2],
            slopes: new Array<number>(8).fill(0),
            curvatures: new Array<number>(8).fill(0),
          }),
        ),
      };
      for (const layer of chain.layers)
        layer.sectionSource = AutoMovieGeometryLoftSectionSource.bind(layer, {
          kind: "native",
          inputs,
        });
      for (const [copy, owner] of [
        ["chain", chain],
        ["clone", structuredClone(chain)],
      ] satisfies [string, IAutoMovieLoftChain][])
        for (const station of copy === "chain" ? [0, 10] : [10]) {
          const phase = AutoMovieGeometryLoftSection.phase(owner, station);
          const jet = AutoMovieGeometryLoftSection.jet(owner, station);
          const label: string = `${mode} ${copy} ${station}`;
          assert.ok(phase.success && phase.value !== null && jet.success && jet.value !== null, `${label} owned`);
          assert.ok([-0.37, 0, 0.23, Math.PI / 2, 2.31, 2 * Math.PI].every(
              (phi: number): boolean => {
                const want: IAutoMovieLoftSectionPhase = analytic(
                  phi,
                  mode === "touch" ? 0.2 : 0,
                  mode === "touch" ? 0.1 : 0,
                );
                const got: IAutoMovieLoftSectionPhase = requireLoftSample(phase, phi);
                const full = requireLoftSample(jet, phi);
                return (["p", "t", "tt"] satisfies ("p" | "t" | "tt")[]).every(
                  (key) =>
                    [0, 1].every(
                      (axis: number): boolean =>
                        Math.abs(got[key][axis]! - want[key][axis]!) <= 1e-8 &&
                        Math.abs(full[key][axis]! - want[key][axis]!) <= 1e-8,
                    ),
                );
              },
            ), label);
        }
    }
  });

  /**
   * Bind only complete endpoint families and prepare representable native phase
   * interpolation. A valid basis and four-quarter native endpoint retain their
   * numeric data; out-of-domain endpoint or station data is refused.
   */
  test("bind only complete endpoint families and prepare representable native phase interpolation", (): void => {
    const layer: IAutoMovieLoftChain.ILayer = {
      y: 1,
      coefficients: [1, 2],
      slopes: [3, 4],
      curvatures: [5, 6],
    };
    const basis: IAutoMovieLoftSectionSourceFamily = {
      kind: "basis",
      order: 1,
      rows: [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    };
    const extents: IAutoMovieViewSectionField.IStationJet[] = [
      [8, 1, -1],
      [9, 2, -2],
      [10, 3, -3],
      [11, 4, -4],
    ];
    const shoulders: IAutoMovieViewSectionField.IStationJet[] = [
      [0.5, 0.1, -0.1],
      [0.4, 0.1, -0.1],
      [0.3, 0.1, -0.1],
      [0.2, 0.1, -0.1],
    ];
    const native: IAutoMovieLoftSectionSourceFamily = {
      kind: "native",
      inputs: { extents, shoulders },
    };
    for (const family of [basis, native]) {
      const sectionSource = AutoMovieGeometryLoftSectionSource.bind(layer, family);
      const endpoint = AutoMovieGeometryLoftSectionSource.endpoint({ ...layer, sectionSource }, 2);
      assert.ok(endpoint.success && endpoint.value !== null);
      assert.deepEqual(endpoint.value.field, family, "bound finite endpoint family");
      assert.ok(sectionSource.field !== family &&
          sectionSource.snapshot !== sectionSource.field, "field and snapshot are independent copies");
    }

    for (const family of [
      { ...basis, order: 0, rows: [[], [], []] },
      {
        ...basis,
        rows: [
          [1, 2, 3],
          [3, 4],
          [5, 6],
        ],
      },
      { ...native, inputs: { extents: [[8], ...extents.slice(1)], shoulders } },
      {
        ...native,
        inputs: {
          extents,
          shoulders: [[1, 0, 0], ...shoulders.slice(1)],
        },
      },
    ] as unknown as IAutoMovieLoftSectionSourceFamily[])
      assert.ok(throwsError(
          () => AutoMovieGeometryLoftSectionSource.bind(layer, family),
          "actual complete generating family",
        ), "invalid endpoint data of family " + family.kind + " is rejected");

    const curves: IAutoMovieViewConic.ICurve[] = [8, 12].map((radius) => {
      const shoulder: number = Math.SQRT2 - 1;
      const curvature: number = AutoMovieGeometryConicArc.curvature(
        radius,
        radius,
        shoulder,
      );
      return AutoMovieGeometryViewConic.create(
        new Array<number>(4).fill(radius),
        new Array<number>(4).fill(shoulder),
        new Array<number>(4).fill(curvature),
      );
    });
    const prepared: IAutoMovieResult<IAutoMovieLoftPhaseSource.ISource, IAutoMovieGeometryError, null> =
      AutoMovieGeometryLoftPhaseSource.prepare([0, 1], curves);
    if (!prepared.success) throw new Error(readGeometryFailureReason(prepared));
    const station: IAutoMovieLoftPhaseSource.IStation =
      AutoMovieGeometryLoftPhaseSource.station(prepared.value, 0.5, [0.5, 2]);
    const expected: number[][] = [
      [0.5, 0.5],
      [-0.5, 0.5],
      [-2, 2],
    ];
    assert.ok(
      station.weights.length === expected.length &&
        station.weights.every(
          (row: readonly number[], k: number): boolean =>
            row.length === 2 &&
            row.every((w: number, j: number): boolean =>
              nclose(w, expected[k]![j]!, 1e-12),
            ),
        ),
      "linear cardinal weights after a station reparameterization",
    );
    const midpoint = AutoMovieGeometryLoftPhaseSource.point(station, 0);
    assert.ok(
      nclose(midpoint[0]!, 10, 1e-12) && nclose(midpoint[1]!, 0, 1e-12),
      "the midpoint of radius 8 and 12 at phase zero",
    );

    for (const coordinates of [
      [1, 0],
      [-Number.MAX_VALUE, Number.MAX_VALUE],
      [0, Number.MIN_VALUE],
    ])
      assert.ok(!AutoMovieGeometryLoftPhaseSource.prepare(coordinates, curves).success, "source refuses impossible physical cardinal data for " + coordinates);

    const brokenCurve: IAutoMovieViewConic.ICurve = {
      ...curves[0]!,
      quarters: curves[0]!.quarters.map((quarter, index) =>
        index === 0 ? { ...quarter, extents: [0, 8] } : quarter,
      ),
    };
    assert.deepEqual(readGeometryRefusal(AutoMovieGeometryLoftPhaseSource.prepare([0, 1], [brokenCurve, curves[1]!])), "native phase source has malformed quarter data", "source refuses a zero half extent");

    for (const [q, change, reason] of [
      [2, undefined, "no in-domain coordinate"],
      [-1, [1, 0], "no in-domain coordinate"],
    ] as const)
      assert.ok(throwsError(
          () => AutoMovieGeometryLoftPhaseSource.station(prepared.value, q, change),
          reason,
        ), "station refuses " + q + " with change " + change);

    const steep: IAutoMovieResult<IAutoMovieLoftPhaseSource.ISource, IAutoMovieGeometryError, null> =
      AutoMovieGeometryLoftPhaseSource.prepare([0, 0.5], curves);
    if (!steep.success) throw new Error(readGeometryFailureReason(steep));
    assert.ok(throwsError(
        () =>
          AutoMovieGeometryLoftPhaseSource.station(steep.value, 0.25, [
            Number.MAX_VALUE,
            0,
          ]),
        "finite interpolation weights",
      ), "finite change coefficients can still overflow the interpolation weights");
  });

  test("verifies retain, validate, endpoint, bind and regular across scales and refusals", (): void => {
    const rho: number = AutoMovieGeometryViewSection.ELLIPSE;
    const mkOutline = (v0: number, v1: number) => {
      const res = AutoMovieGeometryViewOutline.create({
        knots: [
          { site: "s0", station: 0, value: v0 },
          { site: "s1", station: 10, value: v1 },
        ],
      });
      if (!res.success) throw new Error("outline create failed");
      return res.value;
    };

    for (const scale of [0.1, 1, 10]) {
      const r: number = 10 * scale;
      const baseChain: IAutoMovieLoftChain = {
        name: `src_${scale}`,
        basis: "spline",
        order: 4,
        rule: "polar",
        samples: 8,
        layers: [
          { y: 0, coefficients: [r, 0, 0, r, -r, 0, 0, -r], slopes: [0, 0, 0, 0, 0, 0, 0, 0] },
          { y: 10, coefficients: [r, 0, 0, r, -r, 0, 0, -r], slopes: [0, 0, 0, 0, 0, 0, 0, 0] },
        ],
      };

      // Plain chain without nativeSource: regular is true, validate returns null, endpoint returns null
      assert.equal(AutoMovieGeometryLoftSectionSource.regular(baseChain), true);
      const valPlain = AutoMovieGeometryLoftSectionSource.validate(baseChain, 0, 1);
      assert.equal(valPlain.success && valPlain.value === null, true);
      const epPlain = AutoMovieGeometryLoftSectionSource.endpoint(baseChain.layers[0]!, 8);
      assert.equal(epPlain.success && epPlain.value === null, true);

      // Retain a valid view source
      const retained = AutoMovieGeometryLoftSectionSource.retain(baseChain, {
        kind: "view",
        extents: [mkOutline(r, r), mkOutline(r, r), mkOutline(-r, -r), mkOutline(-r, -r)],
        fullness: { kind: "shoulder", owner: mkOutline(rho, rho), departures: null },
        domain: [0, 10],
        caps: [],
      });
      assert.equal(AutoMovieGeometryLoftSectionSource.regular(retained), true);
      const valRetained = AutoMovieGeometryLoftSectionSource.validate(retained, 0, 1);
      assert.equal(valRetained.success && valRetained.value !== null, true);

      // Bind a complete endpoint family and verify endpoint accepts it
      const bound = AutoMovieGeometryLoftSectionSource.bind(retained.layers[0]!, {
        kind: "native",
        inputs: {
          extents: [[r, 0, 0], [r, 0, 0], [r, 0, 0], [r, 0, 0]],
          shoulders: [[rho, 0, 0], [rho, 0, 0], [rho, 0, 0], [rho, 0, 0]],
        },
      });
      const layerWithEp: IAutoMovieLoftChain.ILayer = {
        ...retained.layers[0]!,
        sectionSource: bound,
      };
      const epBound = AutoMovieGeometryLoftSectionSource.endpoint(layerWithEp, 8);
      assert.equal(epBound.success && epBound.value !== null, true);

      // Refusals: out-of-range bracket index, stale mutated layer coefficients, incomplete bind family
      assert.equal(AutoMovieGeometryLoftSectionSource.validate(retained, 0, 5).success, false);
      const staleLayer: IAutoMovieLoftChain.ILayer = {
        ...layerWithEp,
        coefficients: [999, 0, 0, r, -r, 0, 0, -r],
      };
      assert.equal(AutoMovieGeometryLoftSectionSource.endpoint(staleLayer, 8).success, false);
      assert.throws(() =>
        AutoMovieGeometryLoftSectionSource.bind(retained.layers[0]!, {
          kind: "native",
          inputs: {
            extents: [[r, 0, 0]],
            shoulders: [[rho, 0, 0]],
          },
        }),
      );
    }
  });
});
