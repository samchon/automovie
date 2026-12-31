import {
  type AutoMovieVector3Tuple,
  type IAutoMovieContourLoft64,
  type IAutoMovieContourLoftEmission64,
  type IAutoMovieContourLoftSink64,
} from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import type { IAutoMovieMeasureContourFace64 } from "../../../geometry/curve/IAutoMovieMeasureContourFace64";
import type {
  IAutoMoviePlanContourWalks64Plans,
} from "../../../geometry/curve/IAutoMoviePlanContourWalks64Plans";
import type {
  IAutoMoviePrepareContourBoundaries64,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64";
import type {
  IAutoMoviePrepareContourDocument64Document,
} from "../../../geometry/curve/IAutoMoviePrepareContourDocument64Document";
import type { IAutoMovieSampleContourRing64 } from "../../../geometry/curve/IAutoMovieSampleContourRing64";
import type { IAutoMovieSplitContourLeaf64 } from "../../../geometry/curve/IAutoMovieSplitContourLeaf64";
import { AutoMovieGeometryContourLoftCurves64 } from "../../../geometry/loft/AutoMovieGeometryContourLoftCurves64";
import { AutoMovieGeometryText } from "../../../text/AutoMovieGeometryText";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IPathTree } from "../../path-tree/IPathTree";
import { pathNode } from "../../path-tree/pathNode";
import { clone } from "../engineCurveMath64/clone";
import type { GenerateContourLoft64Critical } from "./GenerateContourLoft64Critical";
import type { GenerateContourLoft64Observation } from "./GenerateContourLoft64Observation";
import type { GenerateContourLoft64Slice } from "./GenerateContourLoft64Slice";
import type { GenerateContourLoft64StripObservation } from "./GenerateContourLoft64StripObservation";
import type { IContourEdgeUse } from "./IContourEdgeUse";
import type { IContourLoftWork64 } from "./IContourLoftWork64";
import { measureContourFace64 } from "./measureContourFace64";
import { planContourSlabs64 } from "./planContourSlabs64";
import { planContourWalks64 } from "./planContourWalks64";
import { prepareContourBoundaries64 } from "./prepareContourBoundaries64";
import { prepareContourDocument64 } from "./prepareContourDocument64";
import { sampleContourRing64 } from "./sampleContourRing64";
import { splitContourLeaf64 } from "./splitContourLeaf64";
import { tessellateContourStrip64 } from "./tessellateContourStrip64";

/**
 * Generate indexed loft strips from cubic sections and declared topology.
 *
 * Interval groups and critical incidence decide continuation; unsupported
 * groups stay local. Uses the fixed-seam tiling of Fuchs, Kedem and Uselton
 * (1977, https://www.cs.jhu.edu/~misha/Fall13b/Papers/Fuchs77.pdf). Millimetres
 * become metres once. Failed qualification keeps diagnostics and positive-area
 * geometry. Embedding is not proved.
 */
export function generateContourLoft64(
  input: IAutoMovieContourLoft64,
  sink: IAutoMovieContourLoftSink64,
  document: IAutoMoviePrepareContourDocument64Document = requireDocument(input),
): IAutoMovieContourLoftEmission64 {
  const events: IAutoMovieContourLoft64.IEvent[] = document.declaredEvents;
  const eventIndexByRef: Map<GenerateContourLoft64Critical, number> = new Map();
  for (let i: number = 0; i < document.events.length; ++i)
    eventIndexByRef.set(document.events[i]!, i);

  let vertexCount: number = 0,
    triangleCount: number = 0,
    outputFailed: boolean = false;
  let outputFailure: unknown;
  function deliver(operation: () => void): void {
    try {
      operation();
    } catch (primary: unknown) {
      outputFailed = true;
      outputFailure = primary;
      throw primary;
    }
  }
  const unresolved: IAutoMovieContourLoft64.IResult["unresolved"] = [];
  const primitiveRanges: NonNullable<
    IAutoMovieContourLoft64.IResult["primitiveRanges"]
  > = [];
  const stripObservations: NonNullable<
    IAutoMovieContourLoft64.IResult["stripObservations"]
  > = [];
  const vertexMap: Map<string, number> = new Map();
  const owners: Map<AutoMovieVector3Tuple, IContourLoftWork64.IRing> = new Map();
  const keys: Map<AutoMovieVector3Tuple, string> = new Map();
  const pointByKey: Map<string, AutoMovieVector3Tuple> = new Map();
  const phases: Map<Readonly<AutoMovieVector3Tuple>, number> = new Map();
  const leaves: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map();
  function register(
    ring: IContourLoftWork64.IRing,
    knot: IAutoMovieContourLoftCurves64.IKnot,
  ): void {
    const key: string = `${ring.id}:phase:${knot.phase}`;
    owners.set(knot.p, ring);
    phases.set(knot.p, knot.phase);
    keys.set(knot.p, key);
    pointByKey.set(key, knot.p);
    if (knot.leaf !== undefined) leaves.set(knot.p, knot.leaf);
  }
  const sampleToleranceMm: number = input.chordToleranceMm;
  const allRings: IContourLoftWork64.IRing[][] = document.slices.map(
    (
      slice: GenerateContourLoft64Slice,
      si: number,
    ): IContourLoftWork64.IRing[] =>
      slice.loops.map(
        (
          loop: GenerateContourLoft64Observation,
          li: number,
        ): IContourLoftWork64.IRing => {
          const sampled: IAutoMovieSampleContourRing64.IResult =
            sampleContourRing64(loop.curve, sampleToleranceMm);
          const { knots, unsupported }: typeof sampled = sampled;
          const points: AutoMovieVector3Tuple[] = knots.map(
            (knot: IAutoMovieContourLoftCurves64.IKnot): AutoMovieVector3Tuple =>
              knot.p,
          );
          const ring: IContourLoftWork64.IRing = {
            id: `${sampled.name || "unresolved"}.section.${si}.loop.${li}`,
            points: loop.winding < 0 ? [...points].reverse() : points,
            winding: loop.winding,
            period: sampled.period,
            ...(unsupported === undefined ? {} : { unsupported }),
          };
          for (let ki: number = 0; ki < knots.length; ++ki)
            register(ring, knots[ki]!);
          return ring;
        },
      ),
  );

  function index(p: AutoMovieVector3Tuple): number {
    const key: string | undefined = keys.get(p);
    if (key === undefined)
      throw new Error(
        "A generated surface point has no declared curve or terminal identity",
      );
    let existing: number | undefined = vertexMap.get(key);
    if (existing === undefined) {
      existing = vertexCount;
      deliver((): void => sink.vertex(vertexCount, p));
      vertexMap.set(key, vertexCount);
      vertexCount++;
    }
    return existing;
  }
  function triangle(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    c: AutoMovieVector3Tuple,
  ): void {
    const ia: number = index(a),
      ib: number = index(b),
      ic: number = index(c);
    deliver((): void => sink.triangle(ia, ib, ic));
    triangleCount++;
  }
  let contourMutable: boolean = true;
  function inserted(
    p: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ): void {
    const owner: IContourLoftWork64.IRing | undefined = owners.get(a);
    if (!owner || owners.get(b) !== owner)
      throw new Error(
        "A branch slit selected an artificial bridge instead of a generating contour",
      );
    const positiveStart: AutoMovieVector3Tuple = owner.winding > 0 ? a : b;
    const source: IAutoMovieContourLoftCurves64.ILeaf | undefined =
      leaves.get(positiveStart);
    const start: number =
      source === undefined
        ? phases.get(a)!
        : owner.winding > 0
          ? source.start
          : source.end;
    let end: number =
      source === undefined
        ? phases.get(b)!
        : owner.winding > 0
          ? source.end
          : source.start;
    if (source === undefined && owner.winding > 0 && end < start)
      end += owner.period;
    if (source === undefined && owner.winding < 0 && end > start)
      end -= owner.period;
    const unwrapped: number = start + (end - start) * t;
    if (
      t > 0 &&
      t < 1 &&
      (unwrapped <= Math.min(start, end) || unwrapped >= Math.max(start, end))
    )
      throw new Error(
        "Interior contour slit exceeds the scalar phase representation",
      );
    const remainder: number = unwrapped % owner.period;
    const phase: number =
      t === 0
        ? start
        : t === 1
          ? phases.get(b)!
          : remainder < 0
            ? remainder + owner.period
            : remainder;
    if (phase < 0 || phase >= owner.period)
      throw new Error(
        "Interior contour slit exceeds the canonical scalar phase range",
      );
    const key: string = `${owner.id}:phase:${phase}`;
    const existing: AutoMovieVector3Tuple | undefined = pointByKey.get(key);
    if (t > 0 && t < 1 && existing === undefined) {
      if (!contourMutable)
        throw new Error(
          "Shared branch boundary changed after surface emission started",
        );
      const at: number = owner.points.indexOf(a);
      if (at < 0 || owner.points[(at + 1) % owner.points.length] !== b)
        throw new Error("Generating contour subdivision lost adjacency");
      if (source === undefined)
        throw new Error(
          "Interior source slit has no retained polynomial restriction",
        );
      const split: IAutoMovieSplitContourLeaf64.IResult = splitContourLeaf64(
        source,
        unwrapped,
        sampleToleranceMm,
      );
      // join owns this fresh point. Its chord fraction chooses a phase, while
      // the source restriction owns the physical point used by every incident walk.
      p[0] = split.point[0];
      p[1] = split.point[1];
      p[2] = split.point[2];
      const children: IAutoMovieContourLoftCurves64.ILeaf[] = [
        ...split.before,
        ...split.after,
      ];
      const knots: IAutoMovieContourLoftCurves64.IKnot[] = [];
      for (let ci: number = 1; ci < children.length; ++ci) {
        const child: IAutoMovieContourLoftCurves64.ILeaf = children[ci]!;
        const knotKey: string = `${owner.id}:phase:${child.start}`;
        if (pointByKey.has(knotKey))
          throw new Error(
            "Source slit child phase already has a distinct contour occurrence",
          );
        knots.push({
          p:
            child.start === unwrapped
              ? p
              : clone(AutoMovieGeometryContourLoftCurves64.controls(child)[0]!),
          phase: child.start,
          leaf: child,
        });
      }
      leaves.set(positiveStart, children[0]!);
      for (let ki: number = 0; ki < knots.length; ++ki) register(owner, knots[ki]!);
      const toInsert: AutoMovieVector3Tuple[] = new Array(knots.length);
      if (owner.winding > 0) {
        for (let ki: number = 0; ki < knots.length; ++ki)
          toInsert[ki] = knots[ki]!.p;
      } else {
        for (let ki: number = 0; ki < knots.length; ++ki)
          toInsert[ki] = knots[knots.length - 1 - ki]!.p;
      }
      owner.points.splice(at + 1, 0, ...toInsert);
    } else {
      if (
        existing !== undefined &&
        (existing[0] !== p[0] || existing[1] !== p[1] || existing[2] !== p[2])
      )
        throw new Error(
          "One contour source phase has conflicting physical slit points",
        );
      owners.set(p, owner);
      phases.set(p, phase);
      keys.set(p, key);
    }
  }
  const walks: IAutoMoviePlanContourWalks64Plans<IContourLoftWork64.IRing> =
    planContourWalks64(
      (point: AutoMovieVector3Tuple): IContourLoftWork64.IRing | undefined =>
        owners.get(point),
      (point: AutoMovieVector3Tuple): string | undefined => keys.get(point),
      inserted,
    );
  const sourceOrdinalBySlab: Map<number, number> = new Map();
  const plans: IContourLoftWork64.ISlab[] = planContourSlabs64(
    {
      slices: document.slices,
      rings: allRings,
      events: document.events,
      declaredEvents: events,
      intervals: input.intervals,
    },
    sourceOrdinalBySlab,
    document.intervalSlabs,
  );

  const prepared: IAutoMoviePrepareContourBoundaries64.IResult<IContourLoftWork64.IGroup> =
    prepareContourBoundaries64(
      plans,
      allRings,
      document.slices.map(
        (slice: GenerateContourLoft64Slice): number => slice.y,
      ),
      (
        p: AutoMovieVector3Tuple,
      ): IAutoMovieContourLoftCurves64.ILeaf | undefined => leaves.get(p),
      register,
      walks.prepare,
      sampleToleranceMm,
    );

  contourMutable = false;
  for (const plan of plans)
    for (const [groupIndex, group] of plan.groups.entries()) {
      const a: IContourLoftWork64.IRing[] = allRings[plan.k - 1]!,
        b: IContourLoftWork64.IRing[] = allRings[plan.k]!;
      function reportUnresolved(reason?: string): void {
        const interval: number | undefined = sourceOrdinalBySlab.get(plan.k);
        unresolved.push({
          ...(interval !== undefined &&
          input.intervals[interval]?.groups[groupIndex] !== undefined
            ? { interval, group: groupIndex }
            : {}),
          beforeMm: document.slices[plan.k - 1]!.y,
          afterMm: document.slices[plan.k]!.y,
          incoming: group.a.length,
          outgoing: group.b.length,
          ...(reason === undefined ? {} : { reason }),
        });
      }
      if (group.unsupported !== undefined) {
        reportUnresolved(group.unsupported);
        continue;
      }
      const pending: [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ][] = [];
      const quality: Set<string> = new Set();
      let omitted: number = 0;
      let observation: GenerateContourLoft64StripObservation | undefined;
      const pendingFaces: IPathTree<string, true> = { next: new Map() };
      const pendingEdges: IPathTree<string, IContourEdgeUse> = {
        next: new Map(),
      };
      function stage(
        p: AutoMovieVector3Tuple,
        q: AutoMovieVector3Tuple,
        r: AutoMovieVector3Tuple,
      ): void {
        const id0: string | undefined = keys.get(p);
        const id1: string | undefined = keys.get(q);
        const id2: string | undefined = keys.get(r);
        const area: IAutoMovieMeasureContourFace64.IResult =
          measureContourFace64(p, q, r);
        if (
          id0 === undefined ||
          id1 === undefined ||
          id2 === undefined ||
          id0 === id1 ||
          id1 === id2 ||
          id0 === id2 ||
          area.millimetresSquared <= 0 ||
          area.metresSquared <= 0
        ) {
          omitted++;
          quality.add(
            "Unrenderable tile omitted: unresolved identity, repeated index, or nonpositive/overflowed published area",
          );
          return;
        }
        // Sort 3 distinct strings inline by code units.
        let s0: string = id0,
          s1: string = id1,
          s2: string = id2;
        if (AutoMovieGeometryText.compareCodeUnits(s0, s1) > 0) {
          const tmp = s0;
          s0 = s1;
          s1 = tmp;
        }
        if (AutoMovieGeometryText.compareCodeUnits(s1, s2) > 0) {
          const tmp = s1;
          s1 = s2;
          s2 = tmp;
        }
        if (AutoMovieGeometryText.compareCodeUnits(s0, s1) > 0) {
          const tmp = s0;
          s0 = s1;
          s1 = tmp;
        }
        const face: IPathTree<string, true> = pathNode(pendingFaces, [
          s0,
          s1,
          s2,
        ]);
        if (face.value)
          quality.add("Displayable contour group repeats a sheet face");
        face.value = true;
        for (let i: number = 0; i < 3; i++) {
          const ea: string = i === 0 ? id0 : i === 1 ? id1 : id2;
          const eb: string = i === 0 ? id1 : i === 1 ? id2 : id0;
          const node = pathNode(pendingEdges, ea < eb ? [ea, eb] : [eb, ea]);
          node.value ??= { uses: 0, orientation: 0 };
          const edge: IContourEdgeUse = node.value;



          edge.uses++;
          edge.orientation += ea < eb ? 1 : -1;
          if (edge.uses > 2 || (edge.uses === 2 && edge.orientation !== 0))
            quality.add(
              "Displayable contour group has unqualified oriented edge incidence",
            );
        }
        pending.push([p, q, r]);
      }
      try {
        if (group.a.length && group.b.length)
          tessellateContourStrip64(
            walks.resolve(a, group.a),
            walks.resolve(b, group.b),
            stage,
            (point: AutoMovieVector3Tuple): string | undefined =>
              keys.get(point),
            (record: GenerateContourLoft64StripObservation): void => {
              observation = record;
            },
          );
        else {
          const upward: boolean = group.a.length > 0;
          const extrema: GenerateContourLoft64Critical[] = group.critical.filter(
            (e: GenerateContourLoft64Critical): boolean =>
              e.manifoldLink &&
              (upward
                ? e.upperLinkComponents === 0
                : e.lowerLinkComponents === 0),
          );
          const rings: IContourLoftWork64.IRing[] = upward
            ? group.a.map((i: number): IContourLoftWork64.IRing => a[i]!)
            : group.b.map((i: number): IContourLoftWork64.IRing => b[i]!);
          if (extrema.length === 1 && rings.length === 1) {
            const p: AutoMovieVector3Tuple = extrema[0]!.point!;
            keys.set(p, `critical.${eventIndexByRef.get(extrema[0]!) ?? -1}`);
            const ringPts = rings[0]!.points;
            const ringLen: number = ringPts.length;
            for (let i: number = 0; i < ringLen; i++) {
              const q: AutoMovieVector3Tuple = ringPts[i]!,
                r: AutoMovieVector3Tuple =
                  ringPts[i + 1 === ringLen ? 0 : i + 1]!;
              if (upward) stage(q, r, p);
              else stage(r, q, p);
            }
          } else reportUnresolved();
        }
        // Geometry publication is independent of incidence and shading qualification.
        const firstTriangle: number = triangleCount;
        for (let pi: number = 0; pi < pending.length; ++pi) {
          const tile = pending[pi]!;
          triangle(tile[0], tile[1], tile[2]);
        }
        if (pending.length)
          primitiveRanges.push({
            firstTriangle,
            triangleCount: pending.length,
            beforeMm: document.slices[plan.k - 1]!.y,
            afterMm: document.slices[plan.k]!.y,
            group: groupIndex,
            kind: group.a.length && group.b.length ? "strip" : "cap",
            eventNames: group.critical.map(
              (event: GenerateContourLoft64Critical): string =>
                events[eventIndexByRef.get(event)!]!.name,
            ),
          });
        if (observation !== undefined || quality.size) {
          const record: GenerateContourLoft64StripObservation = observation ?? {
            n: group.a.reduce(
              (sum: number, i: number): number => sum + a[i]!.points.length,
              0,
            ),
            m: group.b.reduce(
              (sum: number, i: number): number => sum + b[i]!.points.length,
              0,
            ),
            dpCalls: 0,
            expandedConflicts: 0,
            peakQueue: 0,
            qualified: true,
            diagnostics: [],
          };
          stripObservations.push({
            beforeMm: document.slices[plan.k - 1]!.y,
            afterMm: document.slices[plan.k]!.y,
            group: groupIndex,
            ...record,
            qualified:
              record.qualified &&
              quality.size === 0 &&
              prepared.interactions.get(group)?.qualified !== false,
            diagnostics: [
              ...record.diagnostics,
              ...(prepared.interactions.get(group)?.diagnostics ?? []),
              ...quality,
              ...(omitted
                ? [
                    `Unrenderable primitive count: ${omitted}; retained tile count: ${pending.length}`,
                  ]
                : []),
            ],
          });
        }
      } catch (failure: unknown) {
        if (outputFailed) throw outputFailure;
        reportUnresolved(
          `Contour group tiling unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
        );
      }
    }
  for (const rings of allRings)
    for (const ring of rings)
      deliver((): void =>
        sink.construction(
          ring.id,
          ring.points,
          (point: Readonly<AutoMovieVector3Tuple>): number =>
            phases.get(point)!,
        ),
      );
  return {
    vertices: vertexCount,
    triangles: triangleCount,
    primitiveRanges,
    interactionObservations: prepared.observations,
    stripObservations,
    unresolved,
  };
}

/** The document of a loft whose sink can receive no refusal. */
function requireDocument(
  input: IAutoMovieContourLoft64,
): IAutoMoviePrepareContourDocument64Document {
  const document: ReturnType<typeof prepareContourDocument64> =
    prepareContourDocument64(input);
  if (!document.success) throw new Error(readGeometryFailureReason(document));
  return document.value;
}
