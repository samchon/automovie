import {
  AutoMovieGeometryBernsteinSubdivision64,
} from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import {
  AutoMovieGeometryContourLoftCurves64,
} from "../../../geometry/loft/AutoMovieGeometryContourLoftCurves64";
import { AutoMovieGeometryCurve } from "../../../geometry/curve/AutoMovieGeometryCurve";
import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

import { contourLoftBoundaryOracle } from "../contourLoftBoundaryOracle";
import { contourStripOracle } from "./contourStripOracle";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

const { rectangle, edges, aligned }: typeof contourLoftBoundaryOracle = contourLoftBoundaryOracle;

/**
 * Preserve source-restriction authority, prism area and shared middle-bank
 * scenarios.
 */
export function assertContourLoftBoundaryCore(): {
  sections: IAutoMovieContourLoft64.ISection[];
  input: IAutoMovieContourLoft64;
  mergeAligned: boolean[];
  mergeInserted: boolean[];
} {
  const coefficients: contourStripOracle.V[] = [0, 10, 0, 10].map((x: number): contourStripOracle.V => [x, 0, 0]);

  const coefficientSnapshot: contourStripOracle.V[] = coefficients.map(
    (point: contourStripOracle.V): contourStripOracle.V => [...point],
  );

  const leaf: IAutoMovieContourLoftCurves64.ILeaf = {
    net: coefficients,
    start: 0,
    end: 1,
    depth: 0,
  };

  const restriction: ReturnType<
    typeof AutoMovieGeometryCurve.splitContourLeaf64
  > = AutoMovieGeometryCurve.splitContourLeaf64(leaf, 0.25, 0.25);

  const childLeaves: IAutoMovieContourLoftCurves64.ILeaf[] = [
    ...restriction.before,
    ...restriction.after,
  ];

  assert.ok(nclose(restriction.point[0], 4.375, 0) &&
      nclose(restriction.point[1], 0, 0) &&
      nclose(restriction.point[2], 0, 0) &&
      [
        AutoMovieGeometryContourLoftCurves64.controls(restriction.before[restriction.before.length - 1]).at(
          -1,
        )!,
        AutoMovieGeometryContourLoftCurves64.controls(restriction.after[0])[0],
      ].every((point: contourStripOracle.V): boolean =>
        point.every((value: number, k: number): boolean =>
          nclose(value, restriction.point[k], 0),
        ),
      ), "a source split evaluates the exact shared polynomial endpoint");

  assert.ok(childLeaves.length > 2 &&
      childLeaves.every(
        (child: IAutoMovieContourLoftCurves64.ILeaf): boolean => {
          const net: contourStripOracle.V[] = AutoMovieGeometryContourLoftCurves64.controls(child),
            first: contourStripOracle.V = net[0],
            last: contourStripOracle.V = net[net.length - 1];
          const axis: contourStripOracle.V = [
            last[0] - first[0],
            last[1] - first[1],
            last[2] - first[2],
          ];
          const squared: number = axis.reduce(
            (sum: number, x: number): number => sum + x * x,
            0,
          );
          return net.every((point: contourStripOracle.V): boolean => {
            const projection: number =
              squared === 0
                ? 0
                : point.reduce(
                    (sum: number, value: number, k: number): number =>
                      sum + (value - first[k]) * axis[k],
                    0,
                  ) / squared;
            const t: number = Math.min(1, Math.max(0, projection));
            const distance: number = Math.hypot(
              ...point.map(
                (value: number, k: number): number =>
                  value - first[k] - t * axis[k],
              ),
            );
            return nclose(Math.max(0, distance - 0.25), 0, 0);
          });
        },
      ), "new child chords are repartitioned under the unchanged bound");

  assert.ok(nclose(childLeaves[0].start, 0, 0) &&
      nclose(childLeaves[childLeaves.length - 1].end, 1, 0) &&
      nclose(restriction.before[restriction.before.length - 1].end, 0.25, 0) &&
      nclose(restriction.after[0].start, 0.25, 0) &&
      childLeaves.every(
        (child: IAutoMovieContourLoftCurves64.ILeaf, i: number): boolean =>
          child.start < child.end &&
          (i === 0 || nclose(childLeaves[i - 1].end, child.start, 0)),
      ), "split source intervals retain ordered complete phase ownership");

  assert.ok(throwsError(
      (): ReturnType<typeof AutoMovieGeometryCurve.splitContourLeaf64> =>
        AutoMovieGeometryCurve.splitContourLeaf64(
          { ...leaf, depth: 30 },
          0.25,
          0.25,
        ),
    ), "source splitting retains the limit on additional adaptive subdivision");

  const straight: contourStripOracle.V[] = [0, 1, 2, 3].map((x: number): contourStripOracle.V => [x, 0, 0]);

  for (const depth of [0, 29, 30, 31]) {
    const exact: ReturnType<typeof AutoMovieGeometryCurve.splitContourLeaf64> =
      AutoMovieGeometryCurve.splitContourLeaf64(
        { net: straight, start: 0, end: 1, depth },
        0.25,
        0.25,
      );
    assert.ok(exact.before.length === 1 &&
        exact.after.length === 1 &&
        exact.before[0].depth === depth + 1 &&
        exact.after[0].depth === depth + 1 &&
        nclose(exact.point[0], 0.75, 0) &&
        AutoMovieGeometryContourLoftCurves64.controls(exact.before[0])[3].every(
          (x: number, k: number): boolean =>
            x === AutoMovieGeometryContourLoftCurves64.controls(exact.after[0])[0][k],
        ), "an already qualified exact restriction survives without resetting its ancestry");
  }

  assert.ok(throwsError((): IAutoMovieContourLoftCurves64.ILeaf[] =>
      AutoMovieGeometryContourLoftCurves64.partition(
        {
          original: [straight[0], straight[1], straight[2], straight[3]],
          path: 0,
          start: 0,
          end: 1,
          depth: 31,
        },
        0.25,
      ),
    ), "an unrepresentable compressed half path still refuses");

  for (const phase of [0, 1, Infinity])
    assert.ok(throwsError(
        (): ReturnType<typeof AutoMovieGeometryCurve.splitContourLeaf64> =>
          AutoMovieGeometryCurve.splitContourLeaf64(leaf, phase, 0.25),
        "strict interior",
      ), "an unresolved or noninterior split phase refuses");

  assert.ok(coefficients.every((point: contourStripOracle.V, i: number): boolean =>
      point.every((value: number, k: number): boolean =>
        nclose(value, coefficientSnapshot[i][k], 0),
      ),
    ), "source splitting and refusal preserve caller coefficients");

  const sections: IAutoMovieContourLoft64.ISection[] = [3, 5, 4].map(
    (count: number, i: number): IAutoMovieContourLoft64.ISection => ({
      coordinateMm: i * 2,
      loops: [
        {
          curve: contourStripOracle.curve(`ring-${i}`, contourStripOracle.polygon(count, i * 2, 2, 0.03 * i)),
          winding: 1,
        },
      ],
    }),
  );

  const intervals: IAutoMovieContourLoft64.IInterval[] = sections.slice(1).map(
    (
      section: IAutoMovieContourLoft64.ISection,
      i: number,
    ): IAutoMovieContourLoft64.IInterval => ({
      beforeMm: sections[i].coordinateMm,
      afterMm: section.coordinateMm,
      groups: [{ before: [0], after: [0], supported: true, reason: null }],
    }),
  );

  const input: IAutoMovieContourLoft64 = {
    sections,
    events: [],
    intervals,
    chordToleranceMm: 0.25,
  };

  const result: IAutoMovieContourLoft64.IResult =
    AutoMovieGeometryCurve.tessellateContourLoft64(input);

  assert.deepEqual(result.unresolved, [], "ordinary supported intervals resolve");

  assert.equal(result.primitiveRanges!.length, 2, "one primitive range belongs to each interval");

  assert.ok(aligned(result, sections), "ordinary construction retains exact source-phase meaning");

  const middle: IAutoMovieContourLoft64.IResult["construction"][number] =
    result.construction[1];

  const indices: number[] = middle.points.map((point: contourStripOracle.V): number => {
    const candidates: number[] = [];
    for (let i: number = 0; i < result.mesh.positions.length; i += 3)
      if (
        point.every((value: number, k: number): boolean =>
          nclose(value, result.mesh.positions[i + k], 0),
        )
      )
        candidates.push(i / 3);
    assert.equal(candidates.length, 1, "one physical middle knot uses one shared mesh index");
    return candidates[0];
  });

  const incidence: ReturnType<typeof edges> = edges(result);

  assert.ok(indices.every((id: number, i: number): boolean => {
      const record: { uses: number; orientation: number } | undefined =
        incidence.get(contourStripOracle.edge(id, indices[(i + 1) % indices.length]));
      return record?.uses === 2 && record.orientation === 0;
    }), "every middle-ring atomic edge is shared with opposite traversal");

  const mergeAligned: boolean[] = [],
    mergeInserted: boolean[] = [];

  for (const winding of [1, -1] as const) {
    const prismSections: IAutoMovieContourLoft64.ISection[] = [0, 3, 6].map(
      (y: number, i: number): IAutoMovieContourLoft64.ISection => {
        const curve: IAutoMovieCubicBezierCurve64 = contourStripOracle.curve(
          `prism-${i}`,
          rectangle(y, 0, 3, 1.5),
          [1, 2, 4, 8],
        );
        const spans: AutoMovieCubicBezierControls3[] = curve.spans.flatMap(
          (
            span: AutoMovieCubicBezierControls3,
          ): AutoMovieCubicBezierControls3[] => {
            const halves: [contourStripOracle.V[], contourStripOracle.V[]] = AutoMovieGeometryBernsteinSubdivision64.split(
              span.map(
                (point: Readonly<AutoMovieVector3Tuple>): contourStripOracle.V => [
                  point[0],
                  point[1],
                  point[2],
                ],
              ),
              0.5,
            );
            return halves.map(
              (net: contourStripOracle.V[]): AutoMovieCubicBezierControls3 => [
                net[0],
                net[1],
                net[2],
                net[3],
              ],
            );
          },
        );
        return {
          coordinateMm: y,
          loops: [
            {
              curve: {
                ...curve,
                spans,
                phaseIntervals: curve.phaseIntervals.flatMap(
                  (width: number): number[] => [width / 2, width / 2],
                ),
              },
              winding,
            },
          ],
        };
      },
    );
    const prism: IAutoMovieContourLoft64.IResult =
      AutoMovieGeometryCurve.tessellateContourLoft64({
        sections: prismSections,
        events: [],
        intervals: [
          { beforeMm: 0, afterMm: 3, groups: [{ before: [0], after: [0], supported: true, reason: null }] },
          { beforeMm: 3, afterMm: 6, groups: [{ before: [0], after: [0], supported: true, reason: null }] },
        ],
        chordToleranceMm: 0.25,
      });
    const triangles: contourStripOracle.Triangle[] = [];
    for (let i: number = 0; i < prism.mesh.indices!.length; i += 3)
      triangles.push(
        Array.from(prism.mesh.indices!.slice(i, i + 3))
          .map(
            (id: number): contourStripOracle.V =>
              Array.from(prism.mesh.positions.slice(id * 3, id * 3 + 3)) as contourStripOracle.V,
          ) as contourStripOracle.Triangle,
      );
    assert.ok(nclose(
        contourStripOracle.area(triangles),
        2 * (6 + 3) * 6 * 1e-6,
        108e-6 * Number.EPSILON * 512,
      ), "exact restrictions preserve analytic prism area in square metres");
    assert.ok(aligned(prism, prismSections), "restricted nonuniform phase charts retain evaluated construction");
  }

  for (const winding of [1, -1] as const) {
    const compositionSections: IAutoMovieContourLoft64.ISection[] = [
      {
        coordinateMm: 0,
        loops: [{ curve: contourStripOracle.curve("split-in", rectangle(0, 0, 4, 3)), winding }],
      },
      {
        coordinateMm: 2,
        loops: [
          { curve: contourStripOracle.curve("split-left", rectangle(2, -2, 1, 2)), winding },
          { curve: contourStripOracle.curve("split-right", rectangle(2, 2, 1, 1)), winding },
        ],
      },
      {
        coordinateMm: 4,
        loops: [
          { curve: contourStripOracle.curve("merge-out", rectangle(4, 0, 4, 3)), winding },
        ],
      },
    ];
    const composition: IAutoMovieContourLoft64.IResult =
      AutoMovieGeometryCurve.tessellateContourLoft64({
        sections: compositionSections,
        events: [
          {
            name: "split",
            coordinateMm: 1,
            beforeMm: 0,
            afterMm: 2,
            before: [0],
            after: [0, 1],
            kind: "saddle",
            regular: true,
            terminal: null,
          },
          {
            name: "merge",
            coordinateMm: 3,
            beforeMm: 2,
            afterMm: 4,
            before: [0, 1],
            after: [0],
            kind: "saddle",
            regular: true,
            terminal: null,
          },
        ],
        intervals: [
          {
            beforeMm: 0,
            afterMm: 2,
            groups: [
              { before: [0], after: [0, 1], supported: true, reason: null },
            ],
          },
          {
            beforeMm: 2,
            afterMm: 4,
            groups: [
              { before: [0, 1], after: [0], supported: true, reason: null },
            ],
          },
        ],
        chordToleranceMm: 0.25,
      });
    const compositionEdges: ReturnType<typeof edges> = edges(composition);
    let bankEdges: number = 0,
      badBankEdges: number = 0;
    for (const bank of composition.construction.slice(1, 3)) {
      const bankIds: number[] = bank.points.map((point: contourStripOracle.V): number => {
        const matching: number[] = [];
        for (let i: number = 0; i < composition.mesh.positions.length; i += 3)
          if (
            point.every((value: number, k: number): boolean =>
              nclose(value, composition.mesh.positions[i + k], 0),
            )
          )
            matching.push(i / 3);
        return matching.length === 1 ? matching[0] : -1;
      });
      for (let i: number = 0; i < bankIds.length; i++) {
        bankEdges++;
        const record: { uses: number; orientation: number } | undefined =
          compositionEdges.get(
            contourStripOracle.edge(bankIds[i], bankIds[(i + 1) % bankIds.length]),
          );
        if (
          bankIds[i] < 0 ||
          bankIds[(i + 1) % bankIds.length] < 0 ||
          record?.uses !== 2 ||
          record.orientation !== 0
        )
          badBankEdges++;
      }
    }
    const overfull: { edge: string; uses: number; orientation: number }[] = [
      ...compositionEdges,
    ]
      .filter(
        (entry: [string, { uses: number; orientation: number }]): boolean =>
          entry[1].uses > 2,
      )
      .map(
        ([edge, record]: [string, { uses: number; orientation: number }]): {
          edge: string;
          uses: number;
          orientation: number;
        } => ({ edge, ...record }),
      );
    assert.ok(composition.mesh.indices!.length > 0 &&
        bankEdges > 0 &&
        badBankEdges === 0, `split/merge composition retains finite geometry and both shared contour banks (bank edges ${bankEdges}, bad ${badBankEdges}, overfull ${JSON.stringify(overfull)})`);
    mergeAligned.push(aligned(composition, compositionSections));
  }
  return { sections, input, mergeAligned, mergeInserted };
}
