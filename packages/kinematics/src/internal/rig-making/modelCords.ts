import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelLine,
  IAutoMovieModelPlace,
  IAutoMovieQuaternion,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsCordMechanics } from "@automovie/physics";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { contactLink } from "./contactLink";
import { cordPointsFit } from "./cordPointsFit";
import { looseId } from "./looseId";
import { rigFinding } from "./rigFinding";
import { rigLosses } from "./rigLosses";
import { rigProperty } from "./rigProperty";
import {
  type IGuidedRound,
  type IRoutedCord,
  type IRoutedCordArc,
  type IRoutedCordSpan,
  routeGuidedCord,
} from "./routeGuidedCord";
import { siteId } from "./siteId";

/**
 * Dimensionless relative length tolerance (1e-9, i.e., 1 nm per metre, ~4.5e6 binary64 ulps)
 * absorbing rigid-transform and vector-distance rounding when comparing rest length against
 * anchor separation across metre-scale models.
 */
const ROUNDING: number = 1e-9;

/** The axes of the model. */
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Make a cord of each line of a model whose matter and length are stated.
 *
 * Its rest shape is the line without a load: straight and in its whole length. Where it
 * hangs is no datum of the rig, but follows from the links that hold it, each at the place
 * in its own frame at which the line is made fast. What runs on beyond a site hangs free,
 * so the site holds an inner point.
 *
 * It is divided into pieces of half the length `(B / w)^(1/3)`, at which a cord of the
 * stiffness `B` and the weight `w` for each metre bends under it, or of 1/32 of its length
 * where that is longer. A stated `deviation` makes the pieces as short as the curve needs
 * in which a limp line would hang there at rest. A stiff line is pressed into another curve,
 * and a joint that moves changes it. So a warning tells how long the pieces are and what they
 * miss.
 *
 * A flat line bends over its flat side by its stated stiffness. Within that side it is taken as
 * even matter, whose resistance is greater by the square of the width over the thickness. It
 * touches others with half of its thickness, also where it stands on its edge. A warning tells both. A line that makes no cord is named in a warning. One that is
 * shorter than the distance of what holds it, and does not stretch, is reported and gets
 * that distance as its length.
 *
 * @param riding The parts that ride each link.
 * @param sites The sites of the model, those of a limp part already on it.
 * @param limp Ids of the parts that are matter of their own.
 * @param taken Ids of the links and the sites.
 */
export function modelCords(
  source: IModelSource,
  tree: IModelTree,
  riding: ReadonlyMap<string, readonly string[]>,
  sites: readonly IAutoMovieRigSite[],
  limp: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): readonly IAutoMovieRigLooseCord[] {
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  let frames: ReadonlyMap<string, IAutoMovieRigidTransform> | undefined;
  let carriers: ReadonlyMap<string, string> | undefined;
  let contacts: Map<string, IAutoMovieModelPlace> | undefined;
  let joints: ReadonlySet<string> | undefined;
  let loose: ReadonlySet<string> | undefined;
  let toRoot: ReturnType<typeof AutoMovieGeometryRigidTransform.preparePoint> | undefined;
  let turnToRoot: ReturnType<typeof AutoMovieGeometryRigidTransform.prepareLocalDirection> | undefined;
  const cords: readonly IAutoMovieRigLooseCord[] = source.lines.flatMap(
    (line, index): readonly IAutoMovieRigLooseCord[] => {
      if (stated.has(line.id)) return [];
      const cord: IAutoMovieRigLooseCord | string | null = lay(line, index);
      if (cord === null) return [];
      if (typeof cord !== "string") return [cord];
      losses.push([line.id, cord]);
      return [];
    },
  );
  report.push(...rigLosses(losses));
  return cords;

  /** A missing cord returns a reason, or null when its fault is already reported. */
  function lay(
    line: IAutoMovieCompiledModel.ILine,
    index: number,
  ): IAutoMovieRigLooseCord | string | null {
    const { matter, length, deviation } = line;
    const through: readonly IAutoMovieCompiledModel.ILinePass[] = line.through ?? [];
    const read = (result: IAutoMovieStagingResult<number>): number | null =>
      rigProperty(report, ["lines", index], result);
    if (through.some((pass) => pass.round === null))
      return "A line that passes guides or round bodies is drawn along them and hangs by its length only.";
    if (matter === null || length === null)
      return "A line that states no matter or no length of its own is drawn between its ends only.";
    const mass: number = source.masses[line.id] ?? 0;
    if (mass <= 0)
      return "A line without a mass is drawn between its ends only.";
    const from = endOf(line.from);
    const to = from === null ? null : endOf(line.to);
    if (from === null || to === null)
      return "A line that is made fast to no rigid part is drawn between its ends only.";
    const radius: number | null = line.section === null
      ? line.radius
      : read(
          AutoMoviePhysicsCordMechanics.equivalentCircularRadius(line.section),
        );
    if (radius === null) return null;
    if (through.length > 0)
      return layGuided(line, index, from, to, matter, length, mass, radius, through, read);
    const apart: number = AutoMovieGeometryVector3.distance(from.at, to.at);
    const { left, short, free, whole } = AutoMoviePhysicsCordMechanics.fitLength(
      {
        length,
        before: from.beyond,
        after: to.beyond,
        apart,
        stretchable: matter.stretch !== null,
      },
    );
    if (short)
      report.push(rigFinding({
        kind: "conflict",
        segments: ["lines", index],
        value: line.id,
        expected: `A line of at least ${apart + from.beyond + to.beyond} m, or one whose matter stretches`,
        reason: `"${line.id}" has ${left} m between two holds that are ${apart} m apart at rest. The rig gives it ${whole} m.`,
        fix: "State its true length, bring the holds together, or state how its matter stretches.",
      }));
    if (free <= 0) return null;
    const density: number = AutoMoviePhysicsCordMechanics.density({
      mass,
      spread: 0,
      length: whole,
    });
    // A stretched line hangs taut at the anchor separation. Its mass still
    // belongs to the unstretched length.
    const curvature: number | null = read(
      AutoMoviePhysicsCordMechanics.catenaryCurvature({
        from: from.at,
        to: to.at,
        length: Math.max(free, apart),
      }),
    );
    const bending: number | null = read(
      AutoMoviePhysicsCordMechanics.pieceLengthForBending({
        bend: matter.bend,
        density,
        gravity: AutoMovieGeometryGravity.STANDARD,
        whole,
      }),
    );
    const limit: number | null = deviation === undefined || curvature === null
      ? Infinity
      : read(
          AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
            curvature,
            deviation,
          }),
        );
    if (
      curvature === null ||
      bending === null ||
      limit === null
    )
      return null;
    const { counts, points } = AutoMoviePhysicsCordMechanics.divide({
      lengths: [from.beyond, free, to.beyond],
      bending,
      limit,
      type: "line",
    });
    if (!cordPointsFit(points, report, ["lines", index])) return null;
    const before: number = counts[0]!;
    const inside: number = counts[1]!;
    const after: number = counts[2]!;
    const error: number | null = read(
      AutoMoviePhysicsCordMechanics.chordError({
        curvature,
        piece: free / inside,
      }),
    );
    if (error === null) return null;
    const steps: readonly number[] = [
      ...evenly(from.beyond, before),
      ...evenly(free, inside),
      ...evenly(to.beyond, after),
    ];
    const along: IAutoMovieVector3 = apart > whole * ROUNDING
      ? AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.subtract(to.at, from.at),
          1 / apart,
        )
      : { x: 1, y: 0, z: 0 };
    let way: number = 0 - from.beyond;
    const rest: readonly IAutoMovieVector3[] = [0, ...steps].map((step) => {
      way += step;
      return AutoMovieGeometryVector3.addScaled(from.at, along, way);
    });
    losses.push([
      line.id,
      `${deviation === undefined ? "It states no deviation." : `Its deviation of ${deviation} m is kept for a limp line at rest.`} Its pieces are up to ${steps.reduce((largest, step) => Math.max(largest, step), 0)} m long and miss the curve in which a limp line would hang there at rest by up to ${error} m.`,
    ]);
    const flat: IAutoMovieRigLooseCord.IFlat | null = line.section === null
      ? null
      : flatOf(line.section, from.axes, along, matter.bend, steps.length, index);
    if (line.section !== null)
      losses.push([line.id, `${flat === null ? "Without a usable transverse bending section, it bends to all sides alike and touches others as a round cord of the same cross section." : `It is taken as even matter, so it touches others with half of its thickness, also where it stands on its edge, and resists a bend within its flat side by ${flat.bend} N m².`}`]);
    return {
      type: "cord",
      id: looseId(line.id, taken),
      closed: false,
      rest: toRootFlat(rest),
      fixed: fixedBy([
        [from, before],
        [to, before + inside],
      ]),
      material: `${line.id}#surface`,
      radius,
      density,
      stretch: matter.stretch,
      bend: matter.bend,
      twist: matter.twist,
      damping: matter.damping,
      ...(flat === null ? {} : { flat }),
    };
  }

  /** Lower a line routed over ordered round guides into a loose cord with `begin`, `rest`, and `guides`. */
  function layGuided(
    line: IAutoMovieCompiledModel.ILine,
    index: number,
    from: ICordEnd,
    to: ICordEnd,
    matter: IAutoMovieModelLine.IMatter,
    length: number,
    mass: number,
    radius: number,
    through: readonly IAutoMovieCompiledModel.ILinePass[],
    read: (result: IAutoMovieStagingResult<number>) => number | null,
  ): IAutoMovieRigLooseCord | string | null {
    const contactRadius: number = line.section !== null
      ? line.section.thickness / 2
      : radius;
    const modelGuides: IGuidedRound[] = [];
    const rigGuides: IAutoMovieRigLooseCord.IGuide[] = [];
    for (let i: number = 0; i < through.length; ++i) {
      const pass: IAutoMovieCompiledModel.ILinePass = through[i]!;
      const round = pass.round!;
      const passEnd: ICordEnd | null = endOf(pass.at);
      if (passEnd === null)
        return "A line that passes guides or round bodies is drawn along them and hangs by its length only.";
      if (!(round.radius > contactRadius && round.radius < Infinity)) {
        report.push(rigFinding({
          kind: "range",
          segments: ["lines", index, "through", i, "round", "radius"],
          value: round.radius,
          expected: `A centreline radius above ${contactRadius} m`,
          reason: `Guide ${i} of "${line.id}" has radius ${round.radius} m, which does not exceed the cord contact radius ${contactRadius} m.`,
          fix: "State a guide centreline radius larger than the cord radius or half its flat thickness.",
        }));
        return null;
      }
      const axisModel: IAutoMovieVector3 | null = round.axis === null
        ? null
        : unitRotated(passEnd.axes, round.axis);
      if (round.axis !== null && axisModel === null) {
        report.push(rigFinding({
          kind: "range",
          segments: ["lines", index, "through", i, "round", "axis"],
          value: line.id,
          expected: "A nonzero finite axis direction",
          reason: `Guide ${i} of "${line.id}" has a degenerate axis direction.`,
          fix: "State a nonzero unit direction for the guide axis, or omit it for a sphere.",
        }));
        return null;
      }
      const sideModel: IAutoMovieVector3 | null = round.side === null
        ? null
        : unitRotated(passEnd.axes, round.side);
      if (round.side !== null && sideModel === null) {
        report.push(rigFinding({
          kind: "range",
          segments: ["lines", index, "through", i, "round", "side"],
          value: line.id,
          expected: "A nonzero finite side direction",
          reason: `Guide ${i} of "${line.id}" has a degenerate side direction.`,
          fix: "State a nonzero unit direction for the passing side, or omit it for the shorter way.",
        }));
        return null;
      }
      let drive: IAutoMovieModelLine.IDrive | undefined;
      if (round.drive !== undefined) {
        const { friction, sliding } = round.drive;
        if (!(friction >= 0 && friction < Infinity)) {
          report.push(rigFinding({
            kind: "range",
            segments: ["lines", index, "through", i, "round", "drive", "friction"],
            value: friction,
            expected: "A finite static friction coefficient of at least 0",
            reason: `Guide ${i} of "${line.id}" has invalid drive friction ${friction}.`,
            fix: "State a finite static friction coefficient of at least 0.",
          }));
          return null;
        }
        if (sliding !== undefined && !(sliding >= 0 && sliding <= friction)) {
          report.push(rigFinding({
            kind: "range",
            segments: ["lines", index, "through", i, "round", "drive", "sliding"],
            value: sliding,
            expected: `A finite sliding friction coefficient between 0 and ${friction}`,
            reason: `Guide ${i} of "${line.id}" has invalid sliding friction ${sliding}.`,
            fix: "State a sliding friction coefficient between 0 and friction, or omit it.",
          }));
          return null;
        }
        drive = {
          friction,
          ...(sliding !== undefined ? { sliding } : {}),
        };
      }
      const linkFrame: IAutoMovieRigidTransform = tree.frames.get(passEnd.link)!;
      const toLinkPoint = AutoMovieGeometryRigidTransform.prepareLocalPoint(linkFrame);
      const toLinkDir = AutoMovieGeometryRigidTransform.prepareLocalDirection(linkFrame);
      modelGuides.push({
        at: passEnd.at,
        radius: round.radius,
        axis: axisModel,
        side: sideModel,
      });
      rigGuides.push({
        link: passEnd.link,
        center: toLinkPoint(passEnd.at),
        radius: round.radius,
        axis: axisModel === null ? null : AutoMovieGeometryVector3.normalize(toLinkDir(axisModel)),
        side: sideModel === null ? null : AutoMovieGeometryVector3.normalize(toLinkDir(sideModel)),
        ...(drive === undefined ? {} : { drive }),
      });
    }

    const routed: IRoutedCord = routeGuidedCord(from.at, to.at, modelGuides);
    const apart: number = routed.length;
    const { left, short, free, whole } = AutoMoviePhysicsCordMechanics.fitLength(
      {
        length,
        before: from.beyond,
        after: to.beyond,
        apart,
        stretchable: matter.stretch !== null,
      },
    );
    if (short)
      report.push(rigFinding({
        kind: "conflict",
        segments: ["lines", index],
        value: line.id,
        expected: `A line of at least ${apart + from.beyond + to.beyond} m, or one whose matter stretches`,
        reason: `"${line.id}" has ${left} m between two holds that are ${apart} m apart along its guides at rest. The rig gives it ${whole} m.`,
        fix: "State its true length, bring the holds together, or state how its matter stretches.",
      }));
    if (free <= 0) return null;
    const density: number = AutoMoviePhysicsCordMechanics.density({
      mass,
      spread: 0,
      length: whole,
    });
    const curvature: number | null = read(
      AutoMoviePhysicsCordMechanics.catenaryCurvature({
        from: from.at,
        to: to.at,
        length: Math.max(free, apart),
      }),
    );
    const bending: number | null = read(
      AutoMoviePhysicsCordMechanics.pieceLengthForBending({
        bend: matter.bend,
        density,
        gravity: AutoMovieGeometryGravity.STANDARD,
        whole,
      }),
    );
    const { deviation } = line;
    const limit: number | null = deviation === undefined || curvature === null
      ? Infinity
      : read(
          AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
            curvature,
            deviation,
          }),
        );
    if (curvature === null || bending === null || limit === null) return null;

    const basePiece: number = Math.min(bending, limit);
    const active: (IRoutedCordSpan | IRoutedCordArc)[] = routed.pieces.filter(
      (piece) => piece.length > whole * ROUNDING,
    );
    let before: number;
    let inside: number;
    let after: number;
    let beginPoints: IAutoMovieVector3[];
    let restPoints: IAutoMovieVector3[];
    if (active.length === 0) {
      const { counts, points } = AutoMoviePhysicsCordMechanics.divide({
        lengths: [from.beyond, free, to.beyond],
        bending,
        limit,
        type: "line",
      });
      if (!cordPointsFit(points, report, ["lines", index])) return null;
      before = counts[0]!;
      inside = counts[1]!;
      after = counts[2]!;
      const fallbackSteps: readonly number[] = [
        ...evenly(from.beyond, before),
        ...evenly(free, inside),
        ...evenly(to.beyond, after),
      ];
      let way: number = 0 - from.beyond;
      const straight: IAutoMovieVector3[] = [0, ...fallbackSteps].map((step) => {
        way += step;
        return AutoMovieGeometryVector3.addScaled(from.at, { x: 1, y: 0, z: 0 }, way);
      });
      beginPoints = straight;
      restPoints = straight;
    } else {
      const pieceCounts: number[] = new Array<number>(active.length);
      inside = 0;
      for (let i: number = 0; i < active.length; ++i) {
        const piece = active[i]!;
        let count: number;
        if (piece.type === "span") {
          count = Math.max(1, Math.ceil(piece.length / basePiece));
        } else {
          const arcLimit: number | null = deviation === undefined
            ? Infinity
            : read(
                AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
                  curvature: 1 / piece.radius,
                  deviation,
                }),
              );
          if (arcLimit === null) return null;
          const arcPiece: number = Math.min(
            basePiece,
            arcLimit,
            (piece.radius * Math.PI) / 8,
          );
          count = Math.max(2, Math.ceil(piece.length / arcPiece));
        }
        pieceCounts[i] = count;
        inside += count;
      }
      if (inside < 2) {
        pieceCounts[0] = 2;
        inside = 2;
      }
      before = from.beyond > 0 ? Math.max(1, Math.ceil(from.beyond / basePiece)) : 0;
      after = to.beyond > 0 ? Math.max(1, Math.ceil(to.beyond / basePiece)) : 0;
      const totalPoints: number = before + inside + after + 1;
      if (!cordPointsFit(totalPoints, report, ["lines", index])) return null;

      const firstPiece = active[0]!;
      const lastPiece = active[active.length - 1]!;
      const startDir: IAutoMovieVector3 = firstPiece.type === "arc"
        ? firstPiece.tangent(0)
        : AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.subtract(firstPiece.to, firstPiece.from),
            1 / firstPiece.length,
          );
      const endDir: IAutoMovieVector3 = lastPiece.type === "arc"
        ? lastPiece.tangent(1)
        : AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.subtract(lastPiece.to, lastPiece.from),
            1 / lastPiece.length,
          );

      beginPoints = new Array<IAutoMovieVector3>(totalPoints);
      for (let k: number = 0; k < before; ++k)
        beginPoints[k] = AutoMovieGeometryVector3.addScaled(
          from.at,
          startDir,
          -(from.beyond * ((before - k) / before)),
        );
      let cursor: number = before;
      beginPoints[cursor++] = from.at;
      for (let i: number = 0; i < active.length; ++i) {
        const piece = active[i]!;
        const count: number = pieceCounts[i]!;
        const isLast: boolean = i === active.length - 1;
        if (piece.type === "span") {
          const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
            piece.to,
            piece.from,
          );
          for (let k: number = 1; k <= count; ++k)
            beginPoints[cursor++] = k === count
              ? isLast ? to.at : piece.to
              : AutoMovieGeometryVector3.addScaled(piece.from, delta, k / count);
        } else {
          for (let k: number = 1; k <= count; ++k)
            beginPoints[cursor++] = k === count
              ? isLast ? to.at : piece.to
              : piece.at(k / count);
        }
      }
      for (let k: number = 1; k <= after; ++k)
        beginPoints[cursor++] = AutoMovieGeometryVector3.addScaled(
          to.at,
          endDir,
          to.beyond * (k / after),
        );

      let chordSum: number = 0;
      for (let k: number = before; k < before + inside; ++k)
        chordSum += AutoMovieGeometryVector3.distance(
          beginPoints[k]!,
          beginPoints[k + 1]!,
        );
      const scale: number = free / chordSum;
      restPoints = new Array<IAutoMovieVector3>(totalPoints);
      restPoints[before] = from.at;
      for (let k: number = before - 1; k >= 0; --k)
        restPoints[k] = AutoMovieGeometryVector3.subtract(
          restPoints[k + 1]!,
          AutoMovieGeometryVector3.subtract(beginPoints[k + 1]!, beginPoints[k]!),
        );
      for (let k: number = before; k < before + inside; ++k)
        restPoints[k + 1] = AutoMovieGeometryVector3.addScaled(
          restPoints[k]!,
          AutoMovieGeometryVector3.subtract(beginPoints[k + 1]!, beginPoints[k]!),
          scale,
        );
      for (let k: number = before + inside; k < totalPoints - 1; ++k)
        restPoints[k + 1] = AutoMovieGeometryVector3.add(
          restPoints[k]!,
          AutoMovieGeometryVector3.subtract(beginPoints[k + 1]!, beginPoints[k]!),
        );
    }

    let maxStep: number = 0;
    for (let k: number = 0; k < restPoints.length - 1; ++k) {
      const step: number = AutoMovieGeometryVector3.distance(
        restPoints[k]!,
        restPoints[k + 1]!,
      );
      if (step > maxStep) maxStep = step;
    }
    const error: number | null = read(
      AutoMoviePhysicsCordMechanics.chordError({
        curvature,
        piece: maxStep,
      }),
    );
    if (error === null) return null;
    losses.push([
      line.id,
      `${deviation === undefined ? "It states no deviation." : `Its deviation of ${deviation} m is kept for a limp line at rest.`} Its pieces are up to ${maxStep} m long and miss the curve in which a limp line would hang there at rest by up to ${error} m.`,
    ]);
    const flat: IAutoMovieRigLooseCord.IFlat | null = line.section === null
      ? null
      : flatOfPolyline(line.section, from.axes, restPoints, matter.bend, index);
    if (line.section !== null)
      losses.push([line.id, `${flat === null ? "Without a usable transverse bending section, it bends to all sides alike and touches others as a round cord of the same cross section." : `It is taken as even matter, so it touches others with half of its thickness, also where it stands on its edge, and resists a bend within its flat side by ${flat.bend} N m².`}`]);

    return {
      type: "cord",
      id: looseId(line.id, taken),
      closed: false,
      rest: toRootFlat(restPoints),
      begin: toRootFlat(beginPoints),
      guides: rigGuides,
      fixed: fixedBy([
        [from, before],
        [to, before + inside],
      ]),
      material: `${line.id}#surface`,
      radius,
      density,
      stretch: matter.stretch,
      bend: matter.bend,
      twist: matter.twist,
      damping: matter.damping,
      ...(flat === null ? {} : { flat }),
    };
  }

  /** Transform model-space points into a packed Float64Array in the rig root frame. */
  function toRootFlat(points: readonly IAutoMovieVector3[]): Float64Array {
    const transform = (toRoot ??= AutoMovieGeometryRigidTransform.preparePoint(
      AutoMovieGeometryRigidTransform.inverse(tree.frames.get(tree.root)!),
    ));
    const packed: Float64Array = new Float64Array(3 * points.length);
    for (let i: number = 0; i < points.length; ++i) {
      const point: IAutoMovieVector3 = transform(points[i]!);
      packed[3 * i] = point.x;
      packed[3 * i + 1] = point.y;
      packed[3 * i + 2] = point.z;
    }
    return packed;
  }

  /** Per-piece flat-side normals for a guided polyline in the rig root frame. */
  function flatOfPolyline(
    { width, thickness, across }: IAutoMovieModelLine.ISection,
    axes: IAutoMovieQuaternion,
    points: readonly IAutoMovieVector3[],
    bend: number,
    index: number,
  ): IAutoMovieRigLooseCord.IFlat | null {
    const wide: IAutoMovieVector3 | null = unitRotated(axes, across);
    if (wide === null) return null;
    const count: number = points.length - 1;
    const out: Float64Array = new Float64Array(3 * count);
    turnToRoot ??=
      AutoMovieGeometryRigidTransform.prepareLocalDirection(tree.frames.get(tree.root)!);
    for (let k: number = 0; k < count; ++k) {
      const seg: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        points[k + 1]!,
        points[k]!,
      );
      const segLength: number = AutoMovieGeometryVector3.length(seg);
      const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(seg, wide);
      const size: number = AutoMovieGeometryVector3.length(normal);
      if (segLength <= 0 || size <= ROUNDING * segLength) return null;
      const side: IAutoMovieVector3 = turnToRoot(
        AutoMovieGeometryVector3.scale(normal, 1 / size),
      );
      out[3 * k] = side.x;
      out[3 * k + 1] = side.y;
      out[3 * k + 2] = side.z;
    }
    const rigidity: number | null = rigProperty(
      report,
      ["lines", index, "section"],
      AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
        bend,
        width,
        thickness,
      }),
    );
    if (rigidity === null) return null;
    return {
      out,
      thickness,
      bend: rigidity,
    };
  }

  /** Rotate a nonzero finite direction into model space, or `null` if degenerate. */
  function unitRotated(
    axes: IAutoMovieQuaternion,
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3 | null {
    const rotated: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      axes,
      direction,
    );
    const size: number = AutoMovieGeometryVector3.length(rotated);
    if (!(size > ROUNDING && size < Infinity)) return null;
    return AutoMovieGeometryVector3.scale(rotated, 1 / size);
  }

  /** The flat side needs a transverse width and a representable bending rigidity. */
  function flatOf(
    { width, thickness, across }: IAutoMovieModelLine.ISection,
    axes: IAutoMovieQuaternion,
    along: IAutoMovieVector3,
    bend: number,
    count: number,
    index: number,
  ): IAutoMovieRigLooseCord.IFlat | null {
    const wide: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryQuaternion.rotateVector(axes, across),
    );
    const out: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(along, wide);
    const size: number = AutoMovieGeometryVector3.length(out);
    if (size <= ROUNDING) return null;
    const rigidity: number | null = rigProperty(
      report,
      ["lines", index, "section"],
      AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
        bend,
        width,
        thickness,
      }),
    );
    if (rigidity === null) return null;
    turnToRoot ??=
      AutoMovieGeometryRigidTransform.prepareLocalDirection(tree.frames.get(tree.root)!);
    const side: readonly number[] = AutoMovieGeometryVector3.toTuple(
      turnToRoot(AutoMovieGeometryVector3.scale(out, 1 / size)),
    );
    return {
      out: Float64Array.from({ length: 3 * count }, (_, k) => side[k % 3]!),
      thickness,
      bend: rigidity,
    };
  }

  /** Where an end is made fast, or `null` where nothing rigid holds it. */
  function endOf(end: IAutoMovieCompiledModel.ILineEnd): ICordEnd | null {
    if (end.type === "affordance") {
      if (!contacts) {
        contacts = new Map();
        for (const place of source.affordances) {
          const { id } = place;
          if (!contacts.has(id)) contacts.set(id, place);
        }
      }
      const contact = contacts.get(end.affordance);
      if (contact === undefined) return null;
      loose ??=
        new Set(sites.flatMap((site) => site.on.type === "loose" ? [site.id] : []));
      if (loose.has(siteId(tree, contact.id))) return null;
      joints ??= new Set(source.joints.map(({ id }) => id));
      return {
        link: contactLink(contact, joints, tree),
        at: contact.frame.translation,
        axes: contact.frame.rotation,
        beyond: end.overhang ?? 0,
      };
    }
    if (end.part === null)
      return { link: tree.root, at: end.at, axes: UPRIGHT, beyond: 0 };
    carriers ??= new Map([...riding].flatMap(([link, parts]) =>
      parts.map((part): readonly [string, string] => [part, link]),
    ));
    const link: string | undefined = carriers.get(end.part);
    if (link === undefined || limp.has(end.part)) return null;
    frames ??=
      new Map(source.features.map(({ partId, frame: { translation, rotation } }) =>
        [partId, { position: translation, rotation }]));
    const frame: IAutoMovieRigidTransform | undefined = frames.get(end.part);
    if (frame === undefined) return null;
    return {
      link,
      at: AutoMovieGeometryRigidTransform.preparePoint(frame)(end.at),
      axes: frame.rotation,
      beyond: 0,
    };
  }

  /** Each held point on its link, at the place where the line is made fast to it. */
  function fixedBy(
    held: readonly (readonly [end: ICordEnd, point: number])[],
  ): readonly IAutoMovieRigLooseMatter.IFixed[] {
    return [...new Set(held.map(([{ link }]) => link))].map((link) => {
      const toLink = AutoMovieGeometryRigidTransform.prepareLocalPoint(
        tree.frames.get(link)!,
      );
      const own: readonly (readonly [end: ICordEnd, point: number])[] = held.filter(
        ([end]) => end.link === link,
      );
      return {
        link,
        points: Uint32Array.from(own, ([, point]) => point),
        at: Float64Array.from(
          own.flatMap(([{ at }]) =>
            AutoMovieGeometryVector3.toTuple(toLink(at)),
          ),
        ),
      };
    });
  }
}

/** Where a cord is made fast. */
interface ICordEnd {
  /** Id of the link. */
  readonly link: string;

  /** The place in the model at rest. */
  readonly at: IAutoMovieVector3;

  /** The axes in the model in which the end states a direction. */
  readonly axes: IAutoMovieQuaternion;

  /** How far the line runs on beyond it, metres. */
  readonly beyond: number;
}

/** A length in equal steps. */
function evenly(length: number, count: number): readonly number[] {
  return Array.from({ length: count }, () => length / count);
}
