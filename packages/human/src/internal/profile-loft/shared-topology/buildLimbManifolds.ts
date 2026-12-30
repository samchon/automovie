import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_KNUCKLE_PLACE } from "../../measure-landmarks/HUMAN_KNUCKLE_PLACE";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_LEG_FORM } from "../limb/HUMAN_LEG_FORM";
import { humanReliefPlaces } from "../limb/humanReliefPlaces";
import {
  HumanQuadManifoldBuilder,
  type IManifoldVertexSample,
} from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import type { IHumanJoinWidths } from "./resolveHumanJoinWidths";
import { alignSketchColumnsToLoop } from "./alignSketchColumnsToLoop";
import { findNearestRowAlongColumn } from "./findNearestRowAlongColumn";
import { findRowByPlace } from "./findRowByPlace";
import { fitHumanHipReturn } from "./fitHumanHipReturn";
import { fitHumanJoin } from "./fitHumanJoin";
import { focusHumanRelief } from "./focusHumanRelief";
import { humanNailAngles } from "./humanNailAngles";
import { insertHumanNail } from "./insertHumanNail";
import { insertHumanReliefCourses } from "./insertHumanReliefCourses";
import { layHumanDigitRails } from "./layHumanDigitRails";
import { placeHumanAnkleRails } from "./placeHumanAnkleRails";
import { placeHumanHipRails } from "./placeHumanHipRails";
import { placeHumanRails } from "./placeHumanRails";
import { prepareHumanWristJoin } from "./prepareHumanWristJoin";
import { projectHumanSection } from "./projectHumanSection";
import { transportHumanColumns } from "./transportHumanColumns";
import { mixPoint } from "./mixPoint";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { DIGIT_EXIT, readDigitSection, readHumanWeb } from "./readHumanWeb";
import { registerHumanRim } from "./registerHumanRim";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { resolveHumanSectionWall } from "./resolveHumanSectionWall";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { sketchRingCenter } from "./sketchRingCenter";
import { traceHumanExposure } from "./traceHumanExposure";

export const ARM_COLS: number = 40;
export const LEG_COLS: number = 40;
const FOOT_COLS: number = 48;
const LEG_BOUNDARIES: Readonly<Record<number, string>> = {
  6: "thigh", 15: "midThigh", 21: "freeThigh", 25: "distalThigh",
  29: "lowerThigh", 31: "knee", 33: "lowerPatella", 35: "tibialTuberosity",
  41: "calf", 59: "ankleTape",
};

const FINGER_NAMES = ["index", "middle", "ring", "pinky"] as const;
const FINGER_SPANS = [6, 4, 4, 6] as const;
const TOE_SPANS = [6, 4, 4, 4, 6] as const;
const TOE_NAMES = ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"] as const;

/** Reverse a cyclic loop while preserving index 0: `[L[0], L[M-1], L[M-2], ..., L[1]]`. */
export function reverseLoop(loop: readonly number[]): number[] {
  const m: number = loop.length;
  const out: number[] = new Array<number>(m);
  for (let k: number = 0; k < m; ++k) out[k] = loop[(m - k) % m]!;
  return out;
}

/**
 * Stitch an exposed digit and nail plate to a common web or thumb rim.
 */
function buildDigitTube(
  builder: HumanQuadManifoldBuilder,
  rootLoop: readonly number[],
  digitSketch: IHumanSkinSketch,
  nailSketch: IHumanSkinSketch,
  mirrorX: boolean,
  digitOwner: number,
  nailOwner: number,
  ringCount: number,
  seamVertices: Set<number>,
  digit: "thumb" | (typeof FINGER_NAMES)[number] | (typeof TOE_NAMES)[number],
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  sections: IHumanJoinSections | undefined,
  parent?: ReadonlyMap<number, number>,
  webApproach?: ReadonlyMap<number, AutoMovieVector3Tuple>,
): void {
  const m: number = rootLoop.length;
  const suffix: string = mirrorX ? ".right" : "";
  builder.recordBoundary(`${digit}.root${suffix}`, rootLoop);
  const places: readonly number[] = resolveSketchPlaces(digitSketch);
  const rCount: number = digitSketch.rows.length;
  const cCount: number = digitSketch.rows[0]!.length;
  // Start clear of the proximal cap shared with the adjacent web. The
  // thumb has its own aperture and retains its independent base section.
  // Use anatomical stations, independent of the adaptive row count.
  const minStartPlace: number = digit === "thumb" ? 1.15 : DIGIT_EXIT;
  const rBase: number = Math.min(rCount - 3, findRowByPlace(places, minStartPlace));
  const rEnd: number = rCount - 1;

  const rootPts: AutoMovieVector3Tuple[] = rootLoop.map((v) => builder.getPosition(v));
  const colMap: Float64Array = alignSketchColumnsToLoop(digitSketch, rBase, rootPts, mirrorX);

  const bed = digitSketch.places && nailSketch.nail;
  const shaftEnd: number = bed === undefined ? rEnd : findRowByPlace(places, bed.places[0]!);
  const extensor = sketches[`${digit}Extensor${suffix}`] ?? sketches[`${digit}Extensor`];
  const crease = sketches[`${digit}Crease${suffix}`] ?? sketches[`${digit}Crease`];
  const { rows, progress, marks, features } = layHumanDigitRails(
    digitSketch, places, sampleSketchStation(places, rBase), sampleSketchStation(places, shaftEnd),
    ringCount, bed !== undefined, extensor, crease,
  );
  // Restrict the free end of each web to the first unmeasured span.
  // The next complete ring stays on the same bone plane on every ray.
  const rExit: Float64Array = new Float64Array(m);
  const rMaxSearch: number = rows[1]!;
  for (let k: number = 0; k < m; ++k) {
    const rp = rootPts[k]!;
    rExit[k] = findNearestRowAlongColumn(
      digitSketch,
      colMap[k]!,
      rp[0],
      rp[1],
      rp[2],
      rBase,
      rMaxSearch,
      mirrorX,
    );
  }

  const delta: number = colMap[1]! - colMap[0]!;
  const direction: number = Math.sign(delta - cCount * Math.round(delta / cCount));
  const angles = bed ? humanNailAngles(bed.turns[0]!, cCount) : undefined;
  const pulp: Float64Array = Float64Array.from(colMap, (original, k) => {
    if (!angles) return original;
    const n: number = angles.length;
    const index: number = n * ((m + direction * k) % m) / m;
    const a: number = Math.floor(index);
    const first: number = angles[a]!;
    const delta: number = angles[(a + 1) % n]! - first;
    return cCount * ((first + (index - a) * (delta - 360 * Math.round(delta / 360)) + 360) % 360) / 360;
  });
  const twist: Float64Array = transportHumanColumns(colMap, pulp, cCount);
  const ptBuf: Float64Array = new Float64Array(3);
  const nailPart: string = `${digit}Nail${suffix}`;
  let exposedPlate: boolean = false;

  let prevLoop: readonly number[] = rootLoop;
  let collar: readonly number[] = [];
  const rings = rows.length - (bed ? 2 : 1);
  for (let i: number = 0; i < rings; ++i) {
    const uniformR: number = rows[i + 1]!;
    const mark = marks.get(uniformR);
    const phase = progress[i + 1]!;
    const bearing = (k: number): number => (colMap[k]! + twist[k]! * phase) * 360 / cCount;
    const turns = features(uniformR).map((mark) => focusHumanRelief(mark, m, bearing));
    const ringCenter: AutoMovieVector3Tuple | undefined = !bed && sections && i > 0
      ? sketchRingCenter(digitSketch, uniformR, mirrorX) : undefined;
    const nextLoop: number[] = new Array<number>(m);

    for (let k: number = 0; k < m; ++k) {
      const rf: number = i === 0 ? (rExit[k]! + rows[2]!) / 2 : uniformR;
      const col: number = turns.length ? turns.reduce((angle, turn) => turn(angle), bearing(k)) * cCount / 360
        : bed === undefined ? colMap[k]! : (colMap[k]! + twist[k]! * phase + cCount * 2) % cCount;
      const station: number = sampleSketchStation(places, rf);
      // A chord across two digit bearings shortens a measured girth.
      // The fitted profile already contains the bank and the clearance
      // from the adjacent toe in the actual phalangeal frame.
      if (digitSketch.profile && digitSketch.places) {
        const p: AutoMovieVector3Tuple = digitSketch.profile.at(station, col * 360 / cCount);
        ptBuf.set(p);
        if (mirrorX) ptBuf[0] = -p[0];
      } else sampleSketchInto(digitSketch, rf, col, mirrorX, ptBuf, 0);
      const x: number = ptBuf[0]!;
      const y: number = ptBuf[1]!;
      const z: number = ptBuf[2]!;
      // A custom plate has no bed coordinates. Follow the shaft radius
      // up to the first exit of the complete digit, including its crease
      // and extensor. A nail across a gap cannot take over this column.
      const point: AutoMovieVector3Tuple = [x, y, z];
      const wall = sections && !bed ? readHumanJoinWall(
        sections, ringCenter ?? sketchRingCenter(digitSketch, rf, mirrorX), point,
      ) : undefined;
      if (wall && (wall.part === nailPart || wall.source === nailPart)) {
        exposedPlate = true;
        const contact = wall.reading;
        if (contact.part === nailPart) {
          const at: number = nailSketch.places
            ? sampleSketchStation(nailSketch.places, contact.station) : contact.station;
          nextLoop[k] = builder.addVertex({ pos: wall.point, owner: nailOwner, station: at, share: contact.share });
        } else {
          // The rounded shoulder can still belong to the underlying digit.
          nextLoop[k] = builder.addVertex({ pos: wall.point, owner: digitOwner, station, share: col / cCount });
        }
      } else nextLoop[k] = builder.addVertexXYZ(x, y, z, digitOwner, station, col / cCount);
      if (i === 0) seamVertices.add(nextLoop[k]!);
    }
    if (mark) builder.recordBoundary(`${digit}.${mark}${suffix}`, nextLoop);
    if (i === 0) collar = nextLoop;
    if (i === 2) for (let k: number = 0; k < m; ++k) {
      const root: number = rootLoop[k]!;
      const adjacent: number | undefined = parent?.get(root);
      const before: AutoMovieVector3Tuple = adjacent !== undefined ? builder.getPosition(adjacent)
        : webApproach?.get(root) ?? builder.outsidePoint(root)
          ?? mixPoint(rootPts[k]!, builder.getPosition(collar[k]!), -1);
      fitHumanJoin(builder, before, root, [collar[k]!], prevLoop[k]!,
        builder.getPosition(nextLoop[k]!), `${digit}.join${suffix}`);
    }
    builder.stitchLoops(prevLoop, nextLoop);
    prevLoop = nextLoop;
  }

  if (bed !== undefined) {
    prevLoop = insertHumanNail(builder, prevLoop, direction, digitSketch, nailSketch, bed,
      mirrorX, digitOwner, nailOwner, digit, sections);
  } else if (!exposedPlate && sections) {
    sections.notes.push({
      node: nailPart, contract: "the nail emerges from its own digit",
      detail: "No sampled shaft radius exits through the custom nail in the joined section.",
    });
  }

  const tipPos: AutoMovieVector3Tuple = digitSketch.end
    ? [mirrorX ? -digitSketch.end[0] : digitSketch.end[0], digitSketch.end[1], digitSketch.end[2]]
    : sketchRingCenter(digitSketch, rEnd, mirrorX);
  const tipApex: number = builder.addVertex({
    pos: tipPos,
    owner: digitOwner,
    station: places[places.length - 1] ?? rEnd,
    share: 0,
  });
  builder.capLoop(prevLoop, tipApex);
}

type Web = ReturnType<typeof readHumanWeb>;

/**
 * The ball can still cover the nominal free section. Walk the two
 * drawings together through the longer metatarsal crest, taking the first transverse
 * valley actually clear of the complete union. Keep the original
 * transverse plane for the two intersections on the ball or palm.
 */
function webExit(
  builder: HumanQuadManifoldBuilder, sections: IHumanJoinSections | undefined, web: Web,
  a: IHumanSkinSketch, b: IHumanSkinSketch, mirror: boolean, first: string, second: string, width: number,
): Web {
  const suffix: string = mirror ? ".right" : "";
  const belongs = (part: string, name: string): boolean =>
    part === name + suffix || part === name + "Extensor" + suffix || part === name + "Crease" + suffix;
  const opening = (candidate: Web): Web => {
    if (!candidate) return undefined;
    const { point, across } = candidate;
    if (!sections) return candidate.gap > 0 && builder.clearsWeb(point) ? candidate : undefined;
    const reach = Math.max(width, Math.abs(candidate.gap), sections.accuracyMm);
    const projection = projectHumanSection(sections.field.project, point, across, reach, sections.accuracyMm);
    const walls = projection.boundaries;
    let nearest: number = Infinity;
    let result: Web = undefined;
    for (let k: number = 1; k < walls.length; ++k) {
      const from = walls[k - 1]!;
      const to = walls[k]!;
      if (!from.exit || to.exit || !belongs(from.part, first) || !belongs(to.part, second)) continue;
      if (to.t <= from.t) continue;
      const left = resolveHumanSectionWall(sections, projection, k - 1, point, across, reach);
      if (!left || !belongs(left.part, first)) continue;
      const right = resolveHumanSectionWall(sections, projection, k, point, across, reach);
      if (!right || !belongs(right.part, second) || right.t <= left.t) continue;
      const t: number = (left.t + right.t) / 2;
      if (Math.abs(t) >= nearest) continue;
      const middle: AutoMovieVector3Tuple = V.add(point, V.scale(across, t));
      if (!builder.clearsWeb(middle)) continue;
      result = { point: middle, across, gap: right.t - left.t };
      nearest = Math.abs(t);
    }
    return result;
  };
  const initial: Web = opening(web);
  if (initial) return initial;
  const end: number = Math.min(a.places?.at(-1) ?? Infinity, b.places?.at(-1) ?? Infinity,
    Math.max(a.profile?.reach.crest?.to ?? 2, b.profile?.reach.crest?.to ?? 2));
  const places: Set<number> = new Set([...(a.places ?? []), ...(b.places ?? []), 2, end]);
  let low: number = DIGIT_EXIT;
  for (const place of Array.from(places).sort((x, y) => x - y)) {
    if (place <= DIGIT_EXIT || place > end) continue;
    const left = readDigitSection(a, mirror, place);
    const right = readDigitSection(b, mirror, place);
    let next = opening(readHumanWeb(left, right));
    if (!next) {
      low = place;
      continue;
    }
    if (!sections) return next;
    // The combined breakpoints delimit straight rulings of both
    // drawings. Bound displacement by their longest chord, including
    // a changing radius on a stationary section centre.
    let span: number = 0;
    for (const [part, high] of [[a, left], [b, right]] as const) {
      const before = readDigitSection(part, mirror, low);
      for (let k = 0; k < high.row.length; ++k)
        span = Math.max(span, V.distance(before.row[k]!, high.row[k]!));
    }
    let high = place;
    while (span > sections.accuracyMm) {
      const middle = (low + high) / 2;
      if (middle === low || middle === high) break;
      const sample = opening(readHumanWeb(readDigitSection(a, mirror, middle), readDigitSection(b, mirror, middle)));
      if (sample) {
        next = sample;
        high = middle;
      } else low = middle;
      span /= 2;
    }
    return next;
  }
  sections?.notes.push({
    node: first + ".web" + suffix, contract: "each web opens between its own two shafts",
    detail: `No exposed gap between ${first + suffix} and ${second + suffix} through station ${end} with a ${width} mm join. The initial support gap was ${web ? web.gap + " mm" : "undetermined"}.`,
  });
  return undefined;
}

/**
 * A web is one strip traversed in opposite directions by its two digits.
 * Remove the component along the shared edge before turning into either
 * shaft. The two ends still take their derivatives from the palm or ball.
 */
function recordWeb(
  builder: HumanQuadManifoldBuilder, name: string, ids: readonly number[], web: Web,
  first: Map<number, AutoMovieVector3Tuple>, second: Map<number, AutoMovieVector3Tuple>,
): void {
  builder.recordPath(name, ids);
  if (!web) return;
  for (let k = 1; k + 1 < ids.length; ++k) {
    const id: number = ids[k]!;
    const root = builder.getPosition(id);
    const edge = V.unit(V.sub(builder.getPosition(ids[k + 1]!), builder.getPosition(ids[k - 1]!)));
    const across = edge
      ? V.unit(V.sub(web.across, V.scale(edge, V.dot(edge, web.across)))) ?? web.across
      : web.across;
    first.set(id, V.add(root, across));
    second.set(id, V.sub(root, across));
  }
}

/**
 * Start between the section of solid palm or ball and the free gap.
 * Offset the two shoulders of the web in the section's thickness
 * direction. Each fibre spans the full interval from tissue to air.
 */
function seedWeb(
  builder: HumanQuadManifoldBuilder,
  web: Web,
  topV: number,
  botV: number,
  t: number,
  owner: number,
  station: number,
): IManifoldVertexSample {
  const top = builder.getPosition(topV);
  const bottom = builder.getPosition(botV);
  const root = mixPoint(top, bottom, t);
  if (!web) return { pos: root, owner, station, share: 0.5 };
  const center = mixPoint(top, bottom, 0.5);
  const outside: AutoMovieVector3Tuple = [
    web.point[0] + (root[0] - center[0]),
    web.point[1] + (root[1] - center[1]),
    web.point[2] + (root[2] - center[2]),
  ];
  // A thick ball can obscure one shoulder even when the centre
  // already clears. Fan that ray into the same exposed web interval.
  const air = t === 0.5 || builder.clearsWeb(outside) ? outside : web.point;
  const shift: AutoMovieVector3Tuple = [
    (air[0] - root[0]) / 2,
    (air[1] - root[1]) / 2,
    (air[2] - root[2]) / 2,
  ];
  return {
    pos: [root[0] + shift[0], root[1] + shift[1], root[2] + shift[2]],
    owner, station, share: 0.5, webFibre: shift,
  };
}

/** Locate the webs where each facing pair of walls leaves a valley. */
function webColumns(
  arm: IHumanSkinSketch,
  row: number,
  mirror: boolean,
  columns: Float64Array,
  roots: readonly ReturnType<typeof readDigitSection>[],
  webs: readonly Web[],
  spans: readonly number[],
): Float64Array | undefined {
  const n: number = arm.rows[0]!.length;
  const rim: Float64Array = new Float64Array(3 * n);
  for (let c: number = 0; c < n; ++c)
    sampleSketchInto(arm, row, c, mirror, rim, 3 * c);

  // Project the actual facing walls along each interdigit axis. Their
  // midpoint accounts for unequal widths even on the big-toe side.
  const last: number = roots.length - 1;
  const signed = (column: number, left: number, right: number): number => {
    const web = right === left + 1 ? webs[left] : undefined;
    const a = roots[left]!.center;
    const b = roots[right]!.center;
    let distance = 0;
    for (let i = 0; i < 3; ++i) {
      const origin = web ? web.point[i]! : (a[i]! + b[i]!) / 2;
      distance += (rim[3 * column + i]! - origin) * (web ? web.across[i]! : b[i]! - a[i]!);
    }
    return distance;
  };
  let lo: number = 0;
  let hi: number = 0;
  for (let c: number = 1; c < n; ++c) {
    const value: number = signed(c, 0, last);
    if (value < signed(lo, 0, last)) lo = c;
    if (value > signed(hi, 0, last)) hi = c;
  }
  if (lo === hi) return undefined;
  const delta: number = columns[1]! - columns[0]!;
  const forward: number = Math.sign(delta - n * Math.round(delta / n));
  const target: Float64Array = new Float64Array(columns.length);
  for (const side of [1, -1]) {
    const dir: number = side * forward;
    const length: number = (n + dir * (hi - lo)) % n;
    let begin: number = 0;
    let from: number = 0;
    let end: number = 0;
    for (let i: number = 0; i < roots.length; ++i) {
      end += spans[i]!;
      let to: number = length;
      if (i < last) {
        const at = (step: number): number => signed((lo + dir * step + n) % n, i, i + 1);
        let j: number = Math.floor(from) + 1;
        while (j < length && at(j) < 0) ++j;
        const a: number = at(j - 1);
        const b: number = at(j);
        // A recessed root can miss this face of the rim. Divide only
        // the unmeasured span between its two neighbouring crossings.
        if (a >= 0 || b < 0) continue;
        to = j - 1 - a / (b - a);
        if (to <= from || to >= length) continue;
      }
      for (let k: number = begin; k <= end; ++k) {
        const column: number = (side * k + columns.length) % columns.length;
        const place: number = from + (to - from) * ((k - begin) / (end - begin));
        target[column] = (lo + dir * place + n) % n;
      }
      begin = end;
      from = to;
    }
  }
  return target;
}

/**
 * Build one arm + palm + thumb + 4 fingers + 5 nails stitched seamlessly into the trunk's
 * 40-vertex shoulder hole loop using a variable-row anatomical deltoid/axilla collar.
 */
export function buildArmWithHand(
  builder: HumanQuadManifoldBuilder,
  side: "left" | "right",
  shoulderHoleLoop: readonly number[],
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  partIndex: ReadonlyMap<string, number>,
  seamVertices: Set<number>,
  widths: IHumanJoinWidths,
  axillaPlace: number,
  sections?: IHumanJoinSections,
): void {
  const isRight: boolean = side === "right";
  const suffix: string = isRight ? ".right" : "";
  const armSketch: IHumanSkinSketch = (isRight ? sketches["arm.right"] : undefined) ?? sketches.arm!;
  // Every `.right` sketch is authored in left space (`composeHumanSkin.ts`), so always reflect when `isRight`!
  const mirrorArm: boolean = isRight;
  const armOwner: number = partIndex.get(`arm${suffix}`)!;
  const armPlaces: readonly number[] = resolveSketchPlaces(armSketch);
  const armC: number = armSketch.rows[0]!.length;

  const [acromion, crest] = armSketch.deltoid ?? [1.004, 1.092];
  const start: number = Math.max(armPlaces[0]!, Math.min(0.96, acromion - (crest - acromion) / 2));
  const rShoulderMid: number = findRowByPlace(armPlaces, acromion);
  // The axillary tape is the first complete arm profile beyond the deltoid.
  const axilla: number = armSketch.profile?.tapes?.find((p) => p > crest && p < 1.5) ?? 1.18;
  // The arm chart concatenates two bones. The knuckle tape and the
  // beginning of the web at 0.95 metacarpals both belong to the palm.
  const hand = armSketch.palmStations;
  const palmEnd: number = hand
    ? Math.min(armPlaces.at(-1)!, hand.knuckle + (0.95 - HUMAN_KNUCKLE_PLACE)) : 4.24;
  const pad = sketches["thenarPad" + suffix] ?? sketches.thenarPad;
  const thenar = pad?.relief;
  const thumbPlace: number = hand
    ? thenar && thenar.place > hand.wrist && thenar.place < hand.knuckle
      ? thenar.place : (hand.wrist + hand.knuckle) / 2
    : 3.65;
  const rPalmEnd: number = findRowByPlace(armPlaces, palmEnd);
  const holePts: AutoMovieVector3Tuple[] = shoulderHoleLoop.map((v) => builder.getPosition(v));
  const armCols: Float64Array = alignSketchColumnsToLoop(
    armSketch, rShoulderMid, holePts, mirrorArm, [4, 14, 24, 34],
  );

  const fingerData = FINGER_NAMES.map((name) => {
    const sketch: IHumanSkinSketch =
      (isRight ? sketches[`${name}.right`] : undefined) ?? sketches[name]!;
    const nail: IHumanSkinSketch =
      (isRight ? sketches[`${name}Nail.right`] : undefined) ?? sketches[`${name}Nail`]!;
    const mirror: boolean = isRight;
    return { name, sketch, nail, mirror, ...readDigitSection(sketch, mirror) };
  });
  const fingerWebs = fingerData.slice(1).map((b, i) => readHumanWeb(fingerData[i]!, b));
  const palm = webColumns(armSketch, rPalmEnd, mirrorArm, armCols, fingerData, fingerWebs, FINGER_SPANS);

  const thumbSketch: IHumanSkinSketch =
    (isRight ? sketches["thumb.right"] : undefined) ?? sketches.thumb!;
  const mirrorThumb: boolean = isRight;
  const thumbMidRoot: AutoMovieVector3Tuple = sketchRingCenter(
    thumbSketch,
    findRowByPlace(resolveSketchPlaces(thumbSketch), 1.15),
    mirrorThumb,
  );
  const ptBuf: Float64Array = new Float64Array(3);
  const palmTestRow: number = findRowByPlace(armPlaces, thumbPlace);
  let bestThumbC: number = 0;
  let bestThumbD2: number = Infinity;
  for (let c: number = 0; c < ARM_COLS; ++c) {
    const k: number = (ARM_COLS - c) % ARM_COLS;
    sampleSketchInto(armSketch, palmTestRow, armCols[k]!, mirrorArm, ptBuf, 0);
    const d2: number =
      square(ptBuf[0]! - thumbMidRoot[0]) +
      square(ptBuf[1]! - thumbMidRoot[1]) +
      square(ptBuf[2]! - thumbMidRoot[2]);
    if (d2 < bestThumbD2) {
      bestThumbD2 = d2;
      bestThumbC = c;
    }
  }

  // The thumb and index occupy the radial side of the palm. Put the
  // thumb at a constant topological address and transport the fitted
  // bearings through the forearm, well before the web divides.
  const radial: Float64Array = Float64Array.from(armCols, (_, k) =>
    armCols[(k - bestThumbC + ARM_COLS) % ARM_COLS]!);
  const wristTravel: Float64Array = transportHumanColumns(armCols, radial, armC);
  const palmTravel: Float64Array = transportHumanColumns(radial, palm ?? radial, armC);
  const held: readonly number[] = armSketch.profile?.tapes ?? [];
  const tape = (place: number, radius: number): number =>
    held.find((p) => Math.abs(place - p) < radius) ?? place;
  // The independently fitted palm can overlap the forearm tape. Its
  // projection bounds the last exposed arm section on every bearing.
  // Preserve both chart addresses irrespective of the centre ordering.
  const wrist: number = tape(2.98, 0.08);
  const approach = Math.min(armSketch.wristEnd ?? Infinity, wrist - (wrist - tape(2.21, 0.06)) / 13);
  // The proximal palm tape sits behind the radial tape. Its physical
  // place is on the palm itself, outside the arm's coordinate interval.
  const palmWristRow: number = 38;
  const elbow: number = tape(1.998, 0.04);
  const forearm: number = tape(2.21, 0.06);
  const cubital = sketches["cubitalCrease" + suffix] ?? sketches.cubitalCrease;
  const olecranon = sketches["olecranon" + suffix] ?? sketches.olecranon;
  const crease = cubital?.relief;
  const facet = olecranon?.relief;
  const rows = placeHumanRails(armPlaces, [
    [0, start], [3, acromion], [4, crest], [6, axilla], [12, tape(1.5, 0.1)],
    [21, crease?.place ?? elbow - (elbow - tape(1.5, 0.1)) / 10], [22, elbow],
    [24, facet?.place ?? (elbow + forearm) / 2], [26, forearm], [37, approach], [39, wrist],
    [41, 3.12], [45, thumbPlace], [49, palmEnd],
  ]);
  if (hand) {
    // Do not interpolate through the unused arm tail between the bones.
    rows[palmWristRow] = findRowByPlace(armPlaces, hand.wrist);
    // The pad is drawn on the palm's own axis. Its crest also has an
    // arm address, so both contacts can use that same translation.
    const [low, middle, high] = pad ? humanReliefPlaces(pad) : [];
    const offset = thenar && middle !== undefined ? thenar.place - middle : 0;
    const anchors: [number, number][] = [[0, hand.wrist]];
    if (low !== undefined && low + offset > hand.wrist && low + offset < thumbPlace)
      anchors.push([3, low + offset]);
    anchors.push([6, thumbPlace]);
    if (high !== undefined && high + offset > thumbPlace && high + offset < hand.knuckle)
      anchors.push([7, high + offset]);
    anchors.push([9, hand.knuckle]);
    const palmRows = placeHumanRails(armPlaces, anchors);
    rows.set(palmRows.subarray(1), 40);
  }
  const wristArrival: number = palmWristRow;
  const clear: number = Math.max(axilla, axillaPlace);
  // When a broad chest still reaches the upper-arm plane, continue
  // the affected inner generators to the first clear drawing. Never
  // identify two successive stations by clamping to the same tape.
  const common: number = clear < sampleSketchStation(armPlaces, rows[12]!) ? 12 : 22;
  if (common === 22) sections?.notes.push({
    node: `arm${suffix}`, contract: "the axillary fold clears the upper-arm tape",
    detail: `The inner arm emerges at station ${clear}, at or below the upper-arm tape at ${sampleSketchStation(armPlaces, rows[12]!)}. Continued its buried portion towards the elbow.`,
  });
  const release: number = sampleSketchStation(armPlaces, rows[common]!);
  const topY: number = Math.max(...holePts.map((p) => p[1]));
  const bottomY: number = Math.min(...holePts.map((p) => p[1]));
  const height: number = Math.max(1, topY - bottomY);
  const column = (r: number, k: number): number => {
    const at = (j: number): number => armCols[j]!
      + wristTravel[j]! * Math.max(0, Math.min(1, (r - 6) / (wristArrival - 6)))
      + palmTravel[j]! * Math.max(0, (r - 46) / 3);
    const i: number = Math.floor(k);
    const base: number = at(i);
    const turn: number = k === i ? 0 : at((i + 1) % ARM_COLS) - base;
    return (base + (turn - armC * Math.round(turn / armC)) / 2 + 2 * armC) % armC;
  };
  const angles = armSketch.wristBearings;
  const bearing = (col: number): number => {
    if (!angles) return col * 360 / armC;
    const a: number = Math.floor(col);
    const delta: number = angles[(a + 1) % armC]! - angles[a]!;
    return angles[a]! + (col - a) * (delta - 360 * Math.round(delta / 360));
  };
  const elbowRails = insertHumanReliefCourses(armPlaces, rows, 12, 26, cubital, olecranon);
  const elbowTurns = elbowRails.courses.map(({ row, index }) => elbowRails.features(row).map((mark) =>
    focusHumanRelief(mark, ARM_COLS * 2, (k) => bearing(column(index, k / 2)))));
  const wristJoin = hand && prepareHumanWristJoin(armSketch, wrist, sampleSketchStation(armPlaces, rows[42]!),
    Float64Array.from({ length: ARM_COLS * 2 }, (_, c) => column(palmWristRow, (ARM_COLS - c / 2) % ARM_COLS)),
    bearing, isRight, sections);
  const holes = [{ id: "thumb", r0: elbowRails.at(42), r1: elbowRails.at(46), c0: ARM_COLS - 2, c1: ARM_COLS + 2 }];
  // A pair of intersecting tapes has no rectangular strip. Leave the
  // complete guard courses on this grid and connect them in tape order.
  if (wristJoin?.crossed)
    holes.push({ id: "wrist", r0: elbowRails.at(37), r1: elbowRails.at(40), c0: 0, c1: ARM_COLS });
  const { grid: armGrid, ring: armRing, bottomLoop, topLoop, holeLoops } = builder.buildCylinderGrid(
    elbowRails.courses.length,
    ARM_COLS,
    holes,
    (course, c): number => {
      const { row, index: r } = elbowRails.courses[course]!;
      const k: number = (ARM_COLS - c) % ARM_COLS;
      const k0: number = Math.floor(k);
      const k1: number = (k0 + 1) % ARM_COLS;
      const y: number = c % 1 === 0 ? holePts[k0]![1] : (holePts[k0]![1] + holePts[k1]![1]) / 2;
      const depth: number = (topY - y) / height;
      // At the crest the hard station is the upper-arm cap. Along the
      // underside it is the first exposed axillary section. Both paths
      // rejoin the same upper-arm tape without a reversed station.
      const inner: number = k === 14 ? 0 : k === 34 ? 1 : depth * depth * (3 - 2 * depth);
      // Interpolate physical stations. A fractional index into an
      // adaptively sampled drawing has no fixed length on the bone.
      const authored: number = sampleSketchStation(armPlaces, row);
      const station: number = r >= common || release <= acromion ? authored
        : authored + inner * (clear - acromion) * (release - authored) / (release - acromion);
      const rf: number = station === authored ? row : findRowByPlace(armPlaces, station);
      const colF: number = column(r, k);
      if (hand && (r === palmWristRow || r >= 40) && armSketch.profile?.palmAt) {
        const place = r === 40 || r === 41 ? wristJoin?.after(colF, station) ?? station : station;
        const [x, y, z] = armSketch.profile.palmAt(place, colF);
        return builder.addVertexXYZ(isRight ? -x : x, y, z, armOwner, place, colF / armC);
      }
      // The wrist tape is still on the forearm. The first palm row may
      // project behind it on some meridians, shortening the drawn solid.
      // Keep the unburied measured profile up to the tape itself.
      if (r >= 3 && (!hand || r !== palmWristRow) &&
        (station < axilla || (r >= 8 && r <= 39)) && armSketch.profile && angles) {
        const angle = elbowTurns[course]!.reduce((value, turn) => turn(value), bearing(colF));
        const [x, y, z] = armSketch.profile.at(station, angle);
        return builder.addVertexXYZ(isRight ? -x : x, y, z, armOwner, station, colF / armC);
      }
      sampleSketchInto(armSketch, rf, colF, mirrorArm, ptBuf, 0);
      return builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, armOwner, station, colF / armC);
    },
    false,
    (r) => r >= elbowRails.at(4) && r <= elbowRails.at(40),
  );
  const ring = (index: number) => armRing(elbowRails.at(index));
  const weldedBottom: number[] = reverseLoop(bottomLoop);
  builder.stitchLoops(shoulderHoleLoop, weldedBottom);
  const cap: number[] = [];
  for (let k: number = 0; k < ARM_COLS; ++k) {
    const v: number = shoulderHoleLoop[k]!;
    const at = (r: number): number => armGrid[r * ARM_COLS + (ARM_COLS - k) % ARM_COLS]!;
    const before = builder.outsidePoint(v) ?? holePts[k]!;
    fitHumanJoin(builder, before, v, [at(0), at(1), at(2)], at(3), builder.getPosition(at(4)), `shoulder${suffix}`);
    cap.push(at(3));
    seamVertices.add(v);
    seamVertices.add(at(0));
  }
  builder.recordBoundary(`acromion${suffix}`, cap);
  builder.recordBoundary(`deltoid${suffix}`, ring(4));
  builder.recordBoundary(`axilla${suffix}`, ring(6));
  builder.recordBoundary(`upperArm${suffix}`, ring(12));
  builder.recordBoundary(`elbow${suffix}`, ring(22));
  builder.recordBoundary(`forearm${suffix}`, ring(26));
  if (wristJoin?.crossed) wristJoin.join(builder, armOwner, ring(37), ring(40));
  else {
    builder.recordBoundary(`wrist${suffix}`, ring(39));
    if (hand) {
      builder.recordBoundary(`palmWrist${suffix}`, ring(palmWristRow));
      registerHumanRim(builder, `stylion${suffix}`, ring(37), ring(palmWristRow), ring(39), ring(40));
    }
  }
  if (hand) builder.recordBoundary(`knuckle${suffix}`, ring(48));

  const thumbHoleLoop: number[] = holeLoops.get("thumb")!;
  const thumbNailSketch: IHumanSkinSketch =
    (isRight ? sketches["thumbNail.right"] : undefined) ?? sketches.thumbNail!;
  buildDigitTube(
    builder,
    thumbHoleLoop,
    thumbSketch,
    thumbNailSketch,
    mirrorThumb,
    partIndex.get(`thumb${suffix}`)!,
    partIndex.get(`thumbNail${suffix}`)!,
    10,
    seamVertices,
    "thumb",
    sketches,
    sections,
  );

  builder.recordBoundary(`palm${suffix}`, topLoop);
  const palmApproach: Map<number, number> = new Map(topLoop.map((v, k) =>
    [v, armGrid[elbowRails.at(48) * ARM_COLS + (ARM_COLS - k) % ARM_COLS]!]));
  const palmStation: number = sampleSketchStation(armPlaces, rPalmEnd, false);
  const fingerExits = fingerWebs.map((web, i) =>
    webExit(builder, sections, web, fingerData[i]!.sketch, fingerData[i + 1]!.sketch, mirrorArm,
      fingerData[i]!.name, fingerData[i + 1]!.name, widths.fingers));
  const fingerApproaches = fingerData.map(() => new Map<number, AutoMovieVector3Tuple>());
  const fingerRoots: number[][] = builder.splitRingComb(
    topLoop,
    FINGER_SPANS,
    4,
    (i, step, total, topV, botV) => seedWeb(builder, fingerExits[i], topV, botV, step / total, armOwner, palmStation),
    (i, ids) => recordWeb(builder, `${FINGER_NAMES[i]}.web${suffix}`, ids,
      fingerExits[i] ?? fingerWebs[i], fingerApproaches[i]!, fingerApproaches[i + 1]!),
  );
  for (let i: number = 0; i < 4; ++i) {
    const f = fingerData[i]!;
    buildDigitTube(
      builder,
      fingerRoots[i]!,
      f.sketch,
      f.nail,
      f.mirror,
      partIndex.get(`${f.name}${suffix}`)!,
      partIndex.get(`${f.name}Nail${suffix}`)!,
      10,
      seamVertices,
      f.name,
      sketches,
      sections,
      palmApproach,
      fingerApproaches[i],
    );
  }
}

/**
 * Build one leg + foot + 5 toes + 5 nails stitched seamlessly from the trunk's 40-vertex
 * hip/groin bifurcation loop with variable-row anatomical hip collar and monotonic toe web exit.
 */
export function buildLegWithFoot(
  builder: HumanQuadManifoldBuilder,
  side: "left" | "right",
  hipLoop: readonly number[],
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  partIndex: ReadonlyMap<string, number>,
  seamVertices: Set<number>,
  widths: IHumanJoinWidths,
  trunkGrid?: Int32Array,
  sections?: IHumanJoinSections,
): void {
  const isRight: boolean = side === "right";
  const suffix: string = isRight ? ".right" : "";
  const legSketch: IHumanSkinSketch = (isRight ? sketches["leg.right"] : undefined) ?? sketches.leg!;
  const footSketch: IHumanSkinSketch = (isRight ? sketches["foot.right"] : undefined) ?? sketches.foot!;
  const mirrorLeg: boolean = isRight;
  const mirrorFoot: boolean = isRight;
  const legOwner: number = partIndex.get(`leg${suffix}`)!;
  const footOwner: number = partIndex.get(`foot${suffix}`)!;
  const legPlaces: readonly number[] = resolveSketchPlaces(legSketch);
  const footPlaces: readonly number[] = resolveSketchPlaces(footSketch);
  const legC: number = legSketch.rows[0]!.length;
  const footC: number = footSketch.rows[0]!.length;
  const toeData = TOE_NAMES.map((name) => {
    const sketch: IHumanSkinSketch =
      (isRight ? sketches[`${name}.right`] : undefined) ?? sketches[name]!;
    const nail: IHumanSkinSketch =
      (isRight ? sketches[`${name}Nail.right`] : undefined) ?? sketches[`${name}Nail`]!;
    const mirror: boolean = isRight;
    return { name, sketch, nail, mirror, ...readDigitSection(sketch, mirror) };
  });
  const toeWebs = toeData.slice(1).map((b, i) => readHumanWeb(toeData[i]!, b));

  const ball: number = footSketch.profile?.tapes?.find((p) => p > 0.82 && p < 1.1) ?? 0.94;
  const rFootDistal: number = findRowByPlace(footPlaces, ball);
  const tubercle = sketches["navicular" + suffix] ?? sketches.navicular;
  const archDrawing = sketches["archRecess" + suffix] ?? sketches.archRecess;
  const navicular = tubercle?.relief;
  const recess = archDrawing?.relief;
  // Reserve a medial generator on the side of the ankle window and
  // another on the plantar arch, away from heel and ball contacts.
  const crest = navicular && navicular.place > -0.043 && navicular.place < 0.173 ? navicular.place : 0.119;
  const entry = tubercle && humanReliefPlaces(tubercle)[0];
  const footRows = placeHumanRails(footPlaces, [
    [0, footPlaces[0]!], [2, -0.261], [6, -0.043],
    [8, entry !== undefined && entry > -0.043 && entry < crest ? entry : -0.043 + (crest + 0.043) * 2 / 3],
    [9, crest],
    [10, 0.173], [14, recess && recess.place > 0.173 && recess.place < 0.413 ? recess.place : 0.365],
    [15, 0.413],
    [21, 0.68], [24, 0.82], [27, ball],
  ]);
  const footCols: Float64Array = Float64Array.from({ length: FOOT_COLS }, (_, k) =>
    ((FOOT_COLS - k) % FOOT_COLS) * footC / FOOT_COLS);
  const toes = webColumns(footSketch, rFootDistal, mirrorFoot, footCols, toeData, toeWebs, TOE_SPANS);
  const toeTravel = transportHumanColumns(footCols, toes ?? footCols, footC);
  const footColumn = (r: number, c: number): number => {
    const k: number = (FOOT_COLS - c) % FOOT_COLS;
    const drift: number = toeTravel[k]! * Math.max(0, (r - 10) / (footRows.length - 11));
    return (footCols[k]! + drift + 2 * footC) % footC;
  };
  // The ankle window has a fixed perimeter. Its proximal contact uses
  // an existing row. The arch beyond the window can split freely.
  const archRails = insertHumanReliefCourses(footPlaces, footRows, 10, 21, tubercle, archDrawing);
  const archTurns = archRails.courses.map(({ row, index }) => archRails.features(row).map((mark) =>
    focusHumanRelief(mark, FOOT_COLS, (k) => footColumn(index, k) * 360 / footC)));
  const ptBuf: Float64Array = new Float64Array(3);
  const { grid: footGrid, bottomLoop: heelLoop, topLoop: forefootLoop, holeLoops: footHoles } =
    builder.buildCylinderGrid(
      archRails.courses.length,
      FOOT_COLS,
      [{ id: "ankle", r0: 2, r1: 10, c0: 6, c1: 18 }],
      (course, c): number => {
        const { row: rf, index: r } = archRails.courses[course]!;
        const col: number = footColumn(r, c);
        const turns = archTurns[course]!;
        const colF = turns.length ? turns.reduce((angle, turn) => turn(angle), col * 360 / footC) * footC / 360 : col;
        // Take the entire ankle rim from the same intact foot. The
        // middle section in the closed foot drawing is already buried
        // in the leg and cannot supply a departure tangent.
        if (footSketch.profile && (r <= 10 || turns.length)) {
          const p = footSketch.profile.at(sampleSketchStation(footPlaces, rf), colF * 360 / footC);
          ptBuf.set(p);
          if (mirrorFoot) ptBuf[0] = -p[0];
        } else sampleSketchInto(footSketch, rf, colF, mirrorFoot, ptBuf, 0);
        return builder.addVertexXYZ(
          ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, footOwner, sampleSketchStation(footPlaces, rf), colF / footC,
        );
      },
    );

  const heelPos: AutoMovieVector3Tuple = footSketch.start
    ? [mirrorFoot ? -footSketch.start[0] : footSketch.start[0], footSketch.start[1], footSketch.start[2]]
    : sketchRingCenter(footSketch, 0, mirrorFoot);
  const heelApex: number = builder.addVertex({
    pos: heelPos,
    owner: footOwner,
    station: footPlaces[0] ?? 0,
    share: 0,
  });
  builder.capLoop(heelLoop, heelApex);
  builder.recordBoundary(`heel${suffix}`, heelLoop);
  builder.recordBoundary(`ball${suffix}`, forefootLoop);

  const ankleHoleLoop: number[] = footHoles.get("ankle")!;
  const targetAnkleLoop: number[] = reverseLoop(ankleHoleLoop);
  const anklePts: AutoMovieVector3Tuple[] = targetAnkleLoop.map((v) => builder.getPosition(v));
  const hipPts: AutoMovieVector3Tuple[] = hipLoop.map((v) => builder.getPosition(v));

  const tapes: readonly number[] = legSketch.profile?.tapes ?? [];
  // Seat and shin sections interleave with the measured leg stations.
  // Follow the authored keys when the calf moves past a shin section.
  const tape = (place: number): number => {
    const fitted: number | undefined = legSketch.legStations?.[place];
    if (fitted !== undefined) return fitted;
    if (tapes.length !== HUMAN_LEG_FORM.stations.length + 1) return place;
    const index = HUMAN_LEG_FORM.stations.findIndex((s) => s.place === place);
    return index < 0 ? place : tapes[index + 1]!;
  };
  const thigh: number = tape(0.252);
  const knee: number = tape(1.015);
  const tuberosity: number = tape(1.128);
  const pole: number = legSketch.lowerPatella ?? (knee + tuberosity) / 2;
  const seat: number = legSketch.profile?.reach.root ?? 0;
  const bone = sketches["patella" + suffix] ?? sketches.patella;
  const recessDrawing = sketches["infrapatellarHollow" + suffix] ?? sketches.infrapatellarHollow;
  const patella = bone?.relief;
  const hollow = recessDrawing?.relief;
  const legRows = placeHumanRails(legPlaces, [
    [0, seat + (thigh - seat) / 7], [6, thigh], [15, tape(0.53)], [21, tape(0.713)], [25, tape(0.835)],
    [29, tape(0.957)], [30, patella?.place ?? (tape(0.957) + knee) / 2], [31, knee],
    [33, pole], [34, hollow?.place ?? (pole + tuberosity) / 2], [35, tuberosity], [36, tape(1.17)], [39, tape(1.261)],
    [41, tape(1.311)], [43, tape(1.361)], [51, tape(1.62)], [59, tape(1.876)],
    [61, 1.94], [63, 2], [65, Math.min(2.039, legPlaces.at(-1)!)],
  ]);
  const from = alignSketchColumnsToLoop(legSketch, legRows[6]!, hipPts, mirrorLeg, [0, 16, 32, 36]);
  const lastPelvicColumn: number = 32;
  const hipStarts: Float64Array | undefined = sections && placeHumanHipRails(
    sections, legSketch, legPlaces, from, side, lastPelvicColumn, legRows[2]!, legRows[6]!,
  );
  const firstReturn: number = sampleSketchStation(legPlaces, legRows[2]!);
  const to = alignSketchColumnsToLoop(legSketch, legRows[61]!, anklePts, mirrorLeg, [4, 14, 24, 34]);
  const jaws = placeHumanAnkleRails(legSketch, to, legRows[63]!);
  const exposedAnkle = sections && traceHumanExposure(
    sections, legSketch, `leg${suffix}`, [`foot${suffix}`, `navicular${suffix}`], isRight, "ankle",
  );
  const ankleStart = sampleSketchStation(legPlaces, legRows[61]!);
  const ankleEnd = sampleSketchStation(legPlaces, legRows[63]!);
  const anklePlaces: Float64Array = Float64Array.from(to, (column, k) => {
    // Only the two jaws must stay on the caliper plane. The instep
    // can cover the front of the shank earlier than the heel does.
    if (!jaws || k === jaws.medial || k === jaws.lateral) return ankleEnd;
    const row = exposedAnkle?.(column, legRows[63]!, legRows[61]!);
    return row === undefined ? ankleEnd : sampleSketchStation(legPlaces, row);
  });
  const travel: Float64Array = transportHumanColumns(from, to, legC);
  const rings: number[][] = [];
  let previousMid: number[] | undefined;
  let prevLoop: readonly number[] = hipLoop;
  const kneeRails = insertHumanReliefCourses(legPlaces, legRows, 29, 35, bone, recessDrawing);
  for (const { row: rf, index: i } of kneeRails.courses) {
    const loop: number[] = new Array<number>(LEG_COLS);
    const mid: number[] | undefined = i >= 7 && i <= 60 ? new Array<number>(LEG_COLS) : undefined;
    const station: number = sampleSketchStation(legPlaces, rf);
    // Nearby knee supports absorb only their physical share of the turn.
    const t: number = Math.max(0, Math.min(1, (station - thigh) / (1.94 - thigh)));
    // The two reliefs have separate bearings. Rotate the nearest
    // interleaved column onto each peak and grade its neighbours by
    // angle, retaining cyclic order and the posterior meridians.
    const relief = kneeRails.features(rf)[0];
    const bearing = (index: number): number => {
      const k: number = Math.floor(index / 2);
      const j = (k + 1) % LEG_COLS;
      const col = from[k]! + t * travel[k]!;
      const step = from[j]! + t * travel[j]! - col;
      return (col + (index % 2) * (step - legC * Math.round(step / legC)) / 2) * 360 / legC;
    };
    const focus = relief && focusHumanRelief(relief, LEG_COLS * 2, bearing);
    const sample = (input: number, k: number): number => {
      const col: number = focus ? focus(input * 360 / legC) * legC / 360 : input;
      const departure: number = hipStarts?.[k] ?? firstReturn;
      const place: number = i === 63 ? anklePlaces[k]!
        : i === 62 ? (ankleStart + anklePlaces[k]!) / 2
        : i >= 6 || departure === firstReturn ? station : i <= 2
        ? seat + (departure - seat) * ((i + 1) / 3)
        : departure + (thigh - departure) * ((i - 2) / 4);
      if (i <= 63 && legSketch.profile) {
        const [x, y, z] = legSketch.profile.at(place, col * 360 / legC);
        return builder.addVertexXYZ(isRight ? -x : x, y, z, legOwner, place, col / legC);
      }
      sampleSketchInto(legSketch, place === station ? rf : findRowByPlace(legPlaces, place), col, mirrorLeg, ptBuf, 0);
      return builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, legOwner, place, col / legC);
    };
    for (let k: number = 0; k < LEG_COLS; ++k) {
      const col: number = (from[k]! + t * travel[k]! + 2 * legC) % legC;
      loop[k] = sample(col, k);
      if (mid) {
        const j: number = (k + 1) % LEG_COLS;
        const turn: number = from[j]! + t * travel[j]! - col;
        mid[k] = sample((col + (turn - legC * Math.round(turn / legC)) / 2 + legC) % legC, k);
      }
    }
    for (let k: number = 0; k < LEG_COLS; ++k) {
      const j: number = (k + 1) % LEG_COLS;
      const a: number = prevLoop[k]!;
      const b: number = prevLoop[j]!;
      const c: number = loop[j]!;
      const d: number = loop[k]!;
      if (mid && previousMid) {
        builder.addQuad(a, previousMid[k]!, mid[k]!, d);
        builder.addQuad(previousMid[k]!, b, c, mid[k]!);
      } else if (mid) {
        builder.addTri(a, b, mid[k]!);
        builder.addTri(b, c, mid[k]!);
        builder.addTri(mid[k]!, d, a);
      } else if (previousMid) {
        builder.addTri(a, previousMid[k]!, d);
        builder.addTri(previousMid[k]!, b, c);
        builder.addTri(previousMid[k]!, c, d);
      } else builder.addQuad(a, b, c, d);
    }
    // The interpolation between knee and tuberosity keeps the same
    // connectivity even when the drawing supplies no lower pole.
    const name = i === 30 && patella ? "patella" : i === 34 && hollow ? "infrapatellarHollow"
      : i === 33 && legSketch.lowerPatella === undefined ? undefined : LEG_BOUNDARIES[i];
    if (name !== undefined) {
      const ids = mid ? loop.flatMap((v, k) => [v, mid[k]!]) : loop;
      builder.recordBoundary(`${name}${suffix}`, ids);
    }
    previousMid = mid;
    if (Number.isInteger(i)) rings[i] = loop;
    prevLoop = loop;
  }
  builder.stitchLoops(prevLoop, targetAnkleLoop);
  builder.recordBoundary(`ankle${suffix}`, targetAnkleLoop);
  // The malleolar calipers constrain the two lateral extremes. In
  // front and behind, the instep and Achilles turn at different levels.
  // Preserve just the caliper sites through projection onto that union.
  const malleoli: number[] = rings[63]!;
  let inner: number = malleoli[0]!, outer: number = inner;
  for (const v of malleoli) {
    const x: number = builder.getPosition(v)[0];
    if (x < builder.getPosition(inner)[0]) inner = v;
    if (x > builder.getPosition(outer)[0]) outer = v;
  }
  builder.recordPath(`bimalleolar.medial${suffix}`, [jaws ? malleoli[jaws.medial]! : isRight ? outer : inner]);
  builder.recordPath(`bimalleolar.lateral${suffix}`, [jaws ? malleoli[jaws.lateral]! : isRight ? inner : outer]);
  for (let k: number = 0; k < LEG_COLS; ++k) {
    const at = (i: number): number => rings[i]![k]!;
    const start: number = hipLoop[k]!;
    const circumference = 2 * lastPelvicColumn;
    const column = isRight ? (circumference - k) % circumference : k;
    const before = k > lastPelvicColumn ? undefined : trunkGrid
      ? builder.getPosition(trunkGrid[circumference + column]!) : hipPts[k]!;
    fitHumanHipReturn(builder, start, at, before, widths, suffix);
    const ankle: number = targetAnkleLoop[k]!;
    fitHumanJoin(builder, builder.getPosition(at(62)), at(63), [at(64), at(65)],
      ankle, builder.outsidePoint(ankle) ?? anklePts[k]!, `ankle${suffix}`);
    seamVertices.add(start);
    seamVertices.add(ankle);
  }

  const footDistalStation: number = sampleSketchStation(footPlaces, rFootDistal, false);
  const ballApproach: Map<number, number> = new Map(forefootLoop.map((v, k) =>
    [v, footGrid[archRails.at(footRows.length - 2) * FOOT_COLS + (FOOT_COLS - k) % FOOT_COLS]!]));
  const toeExits = toeWebs.map((web, i) =>
    webExit(builder, sections, web, toeData[i]!.sketch, toeData[i + 1]!.sketch, mirrorFoot,
      toeData[i]!.name, toeData[i + 1]!.name, widths.toes));
  const toeApproaches = toeData.map(() => new Map<number, AutoMovieVector3Tuple>());
  const toeRoots: number[][] = builder.splitRingComb(
    forefootLoop,
    TOE_SPANS,
    4,
    (i, step, total, topV, botV) => seedWeb(builder, toeExits[i], topV, botV, step / total, footOwner, footDistalStation),
    (i, ids) => recordWeb(builder, `${TOE_NAMES[i]}.web${suffix}`, ids,
      toeExits[i] ?? toeWebs[i], toeApproaches[i]!, toeApproaches[i + 1]!),
  );
  for (let i: number = 0; i < 5; ++i) {
    const toe = toeData[i]!;
    buildDigitTube(
      builder,
      toeRoots[i]!,
      toe.sketch,
      toe.nail,
      toe.mirror,
      partIndex.get(`${toe.name}${suffix}`)!,
      partIndex.get(`${toe.name}Nail${suffix}`)!,
      7,
      seamVertices,
      toe.name,
      sketches,
      sections,
      ballApproach,
      toeApproaches[i],
    );
  }
}

function square(x: number): number {
  return x * x;
}
