import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
  type IAutoMovieGeometryLineCourse,
  type IAutoMovieGeometryLineInput,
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
import { siteId } from "./siteId";

/**
 * Dimensionless relative length tolerance (1e-9, i.e., 1 nm per metre, ~4.5e6 binary64 ulps)
 * absorbing rigid-transform and vector-distance rounding when comparing rest length against
 * anchor separation across metre-scale models.
 */
const ROUNDING: number = 1e-9;

/** Longest arc piece as a share of its guide's radius, so eight follow half a turn. */
const ARC_STEP: number = Math.PI / 8;

/**
 * What the places where a slack line leaves its guides take of the deviation, or of half the
 * thickness of a line that states none. The pieces keep the rest.
 */
const PLACE_SHARE: number = 1 / 16;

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
  if (source.omitMass) return [];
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
    const { matter, length } = line;
    const deviation: number | undefined = limitOf(line);
    const through: readonly IAutoMovieCompiledModel.ILinePass[] = line.through ?? [];
    const read = <Value>(result: IAutoMovieStagingResult<Value>): Value | null =>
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
    const fit: AutoMoviePhysicsCordMechanics.IFit | null = read(
      AutoMoviePhysicsCordMechanics.fitLength({
        length,
        before: from.beyond,
        after: to.beyond,
        apart,
        stretchable: matter.stretch !== null,
      }),
    );
    if (fit === null) return null;
    const { left, short, free, whole } = fit;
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
    const density: number | null = read(
      AutoMoviePhysicsCordMechanics.density({ mass, spread: 0, length: whole }),
    );
    if (density === null) return null;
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
    // A free end hangs straight, so only the held span needs the deviation.
    const division: AutoMoviePhysicsCordMechanics.IDivision | null = read(
      AutoMoviePhysicsCordMechanics.divide({
        lengths: [from.beyond, free, to.beyond],
        bending,
        limit: [Infinity, limit, Infinity],
        type: "line",
      }),
    );
    if (division === null) return null;
    const { counts, points } = division;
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

  /**
   * Lower a line over ordered round guides into a loose cord with `begin`, `rest` and `guides`.
   *
   * It lies as Geometry lays the line of the model. A contact bends by the inverse of its
   * radius and a free stretch by the catenary of its own length, and each is divided alone.
   */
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
    read: <Value>(result: IAutoMovieStagingResult<Value>) => Value | null,
  ): IAutoMovieRigLooseCord | string | null {
    const contactRadius: number = line.section !== null
      ? line.section.thickness / 2
      : radius;
    const rounds: IAutoMovieGeometryLineInput["stops"][number][] = [];
    const rigGuides: IAutoMovieRigLooseCord.IGuide[] = [];
    for (let i: number = 0; i < through.length; ++i) {
      const pass: IAutoMovieCompiledModel.ILinePass = through[i]!;
      const round = pass.round!;
      const passEnd: ICordEnd | null = endOf(pass.at);
      if (passEnd === null)
        return "A line that passes guides or round bodies is drawn along them and hangs by its length only.";
      // The model lays the centreline at the radius and the clearance as well.
      const reach: number = round.radius + (round.clearance ?? 0);
      if (reach <= contactRadius || reach === Infinity) {
        report.push(rigFinding({
          kind: "range",
          segments: ["lines", index, "through", i, "round", "radius"],
          value: round.radius,
          expected: `A centreline radius above ${contactRadius} m`,
          reason: `Guide ${i} of "${line.id}" holds the centreline at ${reach} m, which is not between the cord contact radius ${contactRadius} m and Infinity.`,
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
        if (friction < 0 || friction === Infinity) {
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
        if (sliding !== undefined && (sliding < 0 || sliding > friction)) {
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
      rounds.push({
        type: "round",
        at: passEnd.at,
        radius: reach,
        axis: axisModel,
        side: sideModel,
      });
      rigGuides.push({
        link: passEnd.link,
        center: toLinkPoint(passEnd.at),
        radius: reach,
        axis: axisModel === null ? null : AutoMovieGeometryVector3.normalize(toLinkDir(axisModel)),
        side: sideModel === null ? null : AutoMovieGeometryVector3.normalize(toLinkDir(sideModel)),
        ...(drive === undefined ? {} : { drive }),
      });
    }

    const deviation: number | undefined = limitOf(line);
    const within: number = PLACE_SHARE * (deviation ?? contactRadius);
    const held: number = length - from.beyond - to.beyond;
    const passage: Omit<IAutoMovieGeometryLineInput, "length"> = {
      stops: [{ type: "point", at: from.at }, ...rounds, { type: "point", at: to.at }],
      ...(line.hangs === undefined ? {} : { hangs: line.hangs }),
      within,
    };
    const declared: IAutoMovieGeometryLineCourse = AutoMovieGeometryModel.layLine({ ...passage, length: held });
    const apart: number = declared.tight;
    const fit: AutoMoviePhysicsCordMechanics.IFit | null = read(
      AutoMoviePhysicsCordMechanics.fitLength({
        length,
        before: from.beyond,
        after: to.beyond,
        apart,
        stretchable: matter.stretch !== null,
      }),
    );
    if (fit === null) return null;
    const { left, short, free, whole } = fit;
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
    const density: number | null = read(
      AutoMoviePhysicsCordMechanics.density({ mass, spread: 0, length: whole }),
    );
    if (density === null) return null;
    const bending: number | null = read(
      AutoMoviePhysicsCordMechanics.pieceLengthForBending({
        bend: matter.bend,
        density,
        gravity: AutoMovieGeometryGravity.STANDARD,
        whole,
      }),
    );
    if (bending === null) return null;
    const isSlack: boolean = free > apart;
    // Slack within the rounding of its length is none, so such a line is laid tight.
    const course: IAutoMovieGeometryLineCourse = isSlack || held <= apart
      ? declared
      : AutoMovieGeometryModel.layLine({ ...passage, length: null });
    const active: readonly (
      | IAutoMovieGeometryLineCourse.IContact
      | IAutoMovieGeometryLineCourse.IStretch
    )[] = course.pieces.filter((piece) => piece.length > whole * ROUNDING);
    const laid: number = active.length === 0
      ? free
      : active.reduce((sum, piece) => sum + piece.length, 0);
    // A line that is stretched at rest is shorter than its way, in each piece by the same share.
    const share: number = free / laid;
    // A tight line leaves its guides at exact places.
    const placed: number = isSlack ? within : 0;
    /** Length on the way, greatest curvature and longest allowed segment of each held piece. */
    const lengths: number[] = [];
    const curvatures: number[] = [];
    const limits: number[] = [];
    /** Whether a hanging stretch told of its assumed vertical axis. A contact has none. */
    let assumed: boolean = false;
    for (const piece of active.length === 0 ? [null] : active) {
      const own: number = piece === null ? free : piece.length;
      let curvature: number | null;
      if (piece?.type === "contact") curvature = 1 / piece.radius;
      else {
        const hung: IAutoMovieStagingResult<number> = AutoMoviePhysicsCordMechanics.catenaryCurvature({
          from: piece?.from ?? from.at,
          to: piece?.to ?? to.at,
          length: own,
        });
        // Every stretch assumes the same vertical axis, so only the first warns of it.
        curvature = read(assumed ? { ...hung, warnings: [] } : hung);
        assumed = true;
      }
      if (curvature === null) return null;
      const kept: number | null = deviation === undefined
        ? Infinity
        : read(
            AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
              curvature,
              deviation: deviation - placed,
            }),
          );
      if (kept === null) return null;
      lengths.push(own);
      curvatures.push(curvature);
      limits.push(
        piece?.type === "contact"
          ? Math.min(kept, piece.radius * ARC_STEP, own / 2)
          : kept,
      );
    }
    // A free end hangs straight, so only the held pieces need the deviation.
    const division: AutoMoviePhysicsCordMechanics.IDivision | null = read(
      AutoMoviePhysicsCordMechanics.divide({
        lengths: [from.beyond, ...lengths, to.beyond],
        bending,
        limit: [Infinity, ...limits, Infinity],
        type: "line",
      }),
    );
    if (division === null) return null;
    const { counts, points: totalPoints } = division;
    if (!cordPointsFit(totalPoints, report, ["lines", index])) return null;
    const before: number = counts[0]!;
    const after: number = counts[counts.length - 1]!;
    const inside: number = totalPoints - 1 - before - after;
    /** Rest length of every segment. The slack stays in the pieces that take it. */
    const steps: readonly number[] = [
      ...evenly(from.beyond, before),
      ...lengths.flatMap((own, i) => evenly(own * share, counts[i + 1]!)),
      ...evenly(to.beyond, after),
    ];
    let beginPoints: readonly IAutoMovieVector3[];
    let restPoints: readonly IAutoMovieVector3[];
    if (active.length === 0) {
      let way: number = 0 - from.beyond;
      beginPoints = [0, ...steps].map((step) => {
        way += step;
        return AutoMovieGeometryVector3.addScaled(from.at, { x: 1, y: 0, z: 0 }, way);
      });
      restPoints = beginPoints;
    } else {
      const laidPoints: IAutoMovieVector3[] = [];
      const startDir: IAutoMovieVector3 = directionAt(active[0]!, 0);
      const endDir: IAutoMovieVector3 = directionAt(active[active.length - 1]!, 1);
      for (let k: number = 0; k < before; ++k)
        laidPoints.push(AutoMovieGeometryVector3.addScaled(
          from.at,
          startDir,
          -(from.beyond * ((before - k) / before)),
        ));
      laidPoints.push(from.at);
      active.forEach((piece, i): void => {
        const count: number = counts[i + 1]!;
        const chord: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(piece.to, piece.from);
        for (let k: number = 1; k < count; ++k)
          laidPoints.push(piece.type === "contact"
            ? piece.at(k / count)
            : AutoMovieGeometryVector3.addScaled(piece.from, chord, k / count));
        laidPoints.push(i === active.length - 1 ? to.at : piece.to);
      });
      for (let k: number = 1; k <= after; ++k)
        laidPoints.push(AutoMovieGeometryVector3.addScaled(
          to.at,
          endDir,
          to.beyond * (k / after),
        ));
      const unloaded: IAutoMovieVector3[] = [laidPoints[0]!];
      steps.forEach((step, k): void => {
        const chord: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          laidPoints[k + 1]!,
          laidPoints[k]!,
        );
        unloaded.push(AutoMovieGeometryVector3.addScaled(
          unloaded[k]!,
          chord,
          step / AutoMovieGeometryVector3.length(chord),
        ));
      });
      beginPoints = laidPoints;
      restPoints = unloaded;
    }

    let error: number = 0;
    for (const [i, own] of lengths.entries()) {
      const missed: number | null = read(
        AutoMoviePhysicsCordMechanics.chordError({
          curvature: curvatures[i]!,
          piece: own / counts[i + 1]!,
        }),
      );
      if (missed === null) return null;
      error = Math.max(error, missed + placed);
    }
    const isMisordered: boolean = active.some((piece) => piece.type === "stretch" && piece.unmet === "order");
    const isUnsettled: boolean = active.some((piece) => piece.type === "stretch" && piece.unmet === "contact");
    const isBounded: boolean = !isMisordered && !isUnsettled;
    losses.push([
      line.id,
      `${deviation === undefined ? "It states no deviation." : isBounded ? `Its deviation of ${deviation} m is kept for a limp line at rest.` : `Its pieces are made for its deviation of ${deviation} m.`} Its pieces are up to ${steps.reduce((largest, step) => Math.max(largest, step), 0)} m long and miss the curve in which a limp line would hang there at rest by ${isBounded ? "up to" : "about"} ${error} m.`,
    ]);
    if (isMisordered)
      losses.push([line.id, "A free stretch is too short to hang over every guide that it meets, so its pieces follow it as if it met none."]);
    if (isUnsettled)
      losses.push([line.id, `The places where it leaves its guides, or its direction there, are not shown to be right within ${within} m, so its pieces can miss the curve by more.`]);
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
    toRoot ??= AutoMovieGeometryRigidTransform.preparePoint(
      AutoMovieGeometryRigidTransform.inverse(tree.frames.get(tree.root)!),
    );
    const transform = toRoot;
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
    if (size <= ROUNDING || size === Infinity) return null;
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

/** The stated deviation in metres. An infinite one limits nothing, so it is taken as absent. */
function limitOf({ deviation }: IAutoMovieCompiledModel.ILine): number | undefined {
  return deviation === Infinity ? undefined : deviation;
}

/** Unit direction of a held piece at its begin, 0, or its end, 1. A free stretch starts along its chord. */
function directionAt(
  piece: IAutoMovieGeometryLineCourse.IContact | IAutoMovieGeometryLineCourse.IStretch,
  share: 0 | 1,
): IAutoMovieVector3 {
  return piece.type === "contact"
    ? piece.tangent(share)
    : AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.subtract(piece.to, piece.from),
      );
}

/** A length in equal steps. */
function evenly(length: number, count: number): readonly number[] {
  return Array.from({ length: count }, () => length / count);
}
