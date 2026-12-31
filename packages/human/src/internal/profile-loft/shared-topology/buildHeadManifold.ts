import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_LIP_STATIONS } from "../face/HUMAN_LIP_STATIONS";
import { intersectHumanSkinStrip } from "../face/intersectHumanSkinStrip";
import { traceHumanAlarJoin } from "../face/traceHumanAlarJoin";
import { traceHumanConchaJoin } from "../face/traceHumanConchaJoin";
import { traceHumanHelixGroove } from "../face/traceHumanHelixGroove";
import { isSelfSymmetricSketch } from "../isSelfSymmetricSketch";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { turnHumanSection } from "../limb/turnHumanSection";
import { HEAD_COLS } from "./HEAD_COLS";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";
import type { IQuadGridHole } from "./IQuadGridHole";
import { alignSketchColumnsToLoop } from "./alignSketchColumnsToLoop";
import { findRowByPlace } from "./findRowByPlace";
import { fitHumanJoin } from "./fitHumanJoin";
import { mapHumanHelix } from "./mapHumanHelix";
import { placeHumanPassage } from "./placeHumanPassage";
import { placeHumanPinnaRim } from "./placeHumanPinnaRim";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { registerHumanRim } from "./registerHumanRim";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { sketchRingCenter } from "./sketchRingCenter";
import { traceHumanSlit } from "./traceHumanSlit";
import { traceHumanVestibule } from "./traceHumanVestibule";

const HEAD_ROWS: number = 48;

interface IHeadWindow {
  readonly rMin: number;
  readonly rMax: number;
  readonly cMin: number;
  readonly cMax: number;
}

/** Find the extent of a feature on its own half of the head. */
function findFeatureOnHead(
  headSketch: IHumanSkinSketch,
  feature: IHumanSkinSketch,
  padMm: number = 1.5,
  right: boolean = false,
  firstRow: number = 0,
): IHeadWindow | undefined {
  let x0: number = Infinity;
  let x1: number = -Infinity;
  let y0: number = Infinity;
  let y1: number = -Infinity;
  let z0: number = Infinity;
  let z1: number = -Infinity;
  for (let r: number = firstRow; r < feature.rows.length; ++r) {
    const row = feature.rows[r]!;
    for (let c: number = 0; c < row.length; ++c) {
      const p = row[c]!;
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
      if (p[2] < z0) z0 = p[2];
      if (p[2] > z1) z1 = p[2];
    }
  }
  const hR: number = headSketch.rows.length;
  const hC: number = headSketch.rows[0]!.length;
  const halfC: number = Math.floor(hC / 2);
  let rMin: number = hR;
  let rMax: number = -1;
  let cMin: number = halfC;
  let cMax: number = -1;
  for (let r: number = 0; r < hR; ++r) {
    const row = headSketch.rows[r]!;
    for (let c: number = 0; c <= halfC; ++c) {
      const p = row[right ? (hC - c) % hC : c]!;
      const x: number = right ? -p[0] : p[0];
      if (
        x >= x0 - padMm &&
        x <= x1 + padMm &&
        p[1] >= y0 - padMm &&
        p[1] <= y1 + padMm &&
        p[2] >= z0 - padMm &&
        p[2] <= z1 + padMm
      ) {
        if (r < rMin) rMin = r;
        if (r > rMax) rMax = r;
        if (c < cMin) cMin = c;
        if (c > cMax) cMax = c;
      }
    }
  }
  if (rMax < rMin) return undefined;
  return { rMin, rMax, cMin, cMax };
}

/** Build a strictly monotonic piecewise-linear mapping from grid indices through landmark anchors. */
function buildMonotonicMap(
  length: number,
  anchors: readonly (readonly [gridIdx: number, sketchVal: number])[],
): Float64Array {
  const out: Float64Array = new Float64Array(length);
  for (let s: number = 0; s < anchors.length - 1; ++s) {
    const [g0, v0] = anchors[s]!;
    const [g1, v1] = anchors[s + 1]!;
    const span: number = Math.max(1, g1 - g0);
    for (let g: number = g0; g <= g1 && g < length; ++g) {
      out[g] = v0 + ((g - g0) / span) * (v1 - v0);
    }
  }
  return out;
}

/**
 * The nose turns underneath itself. In the head grid, run from the
 * cheek across the wing to the columella and from the sill up to the
 * tip. These are section and bearing coordinates of drawHumanNose,
 * independent of the person's size, inclination and protrusion.
 * The two vacant pairs are inside the opening.
 */
type INasalSample = readonly [part: "noseWing" | "columella" | "nose", section: number, bearing: number];
const NASAL_BASE: readonly (readonly (INasalSample | undefined)[])[] = [
  [
    ["noseWing", 1, 0], ["noseWing", 2, 2], ["noseWing", 2.7, 4], ["noseWing", 2.4, 6],
    ["columella", 2, 4], ["columella", 2, 4], ["columella", 2, 6],
  ],
  [
    ["noseWing", 2, 0], ["noseWing", 3, 0], ["noseWing", 3.5, 2], undefined, undefined,
    ["columella", 3, 3.5], ["columella", 3, 6],
  ],
  [
    ["noseWing", 2, 22], ["noseWing", 3, 21], ["noseWing", 4.4, 0], undefined, undefined,
    ["columella", 4, 3.5], ["columella", 4, 6],
  ],
  [
    ["noseWing", 2, 20], ["noseWing", 3, 19], ["noseWing", 4.6, 22], ["noseWing", 5, 1],
    ["nose", 11, 4], ["nose", 12, 2], ["nose", 13, 0],
  ],
  [
    ["noseWing", 2, 18], ["noseWing", 3, 18], ["nose", 8, 4.5], ["nose", 8.5, 4],
    ["nose", 9, 3], ["nose", 9, 1.5], ["nose", 9, 0],
  ],
];

/**
 * Build the complete shared-topology head complex (head + L/R ears with concha and meatus +
 * L/R 48-station lids with supratarsal crease & globe pockets + lips/lipSlit/mouth.sac +
 * the nasal bridge, wings and recessed nostrils) and return its 64-vertex neck loop.
 */
export function buildHeadManifold(
  builder: HumanQuadManifoldBuilder,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  partIndex: ReadonlyMap<string, number>,
  mirrorOwner: (owner: number) => number,
  seamVertices: Set<number>,
  widths: IHumanJoinWidths,
  neckCollarVertices?: number[],
  rightWidths: IHumanJoinWidths = widths,
  central: boolean = (!sketches.columella || isSelfSymmetricSketch(sketches.columella)) &&
    (!sketches.noseTip || isSelfSymmetricSketch(sketches.noseTip)),
  notes: IAutoMovieConstructionDiagnostic[] = [],
  sections?: IHumanJoinSections,
): number[] {
  const headSketch: IHumanSkinSketch = sketches.head!;
  const headPlaces: readonly number[] = resolveSketchPlaces(headSketch);
  const headRCount: number = headSketch.rows.length;
  const headCCount: number = headSketch.rows[0]!.length;
  const headOwner: number = partIndex.get("head")!;
  builder.setReflectionPhases(partIndex, sketches);

  // Each margin includes the full set of contact stations and shares its two
  // ends with the other margin. The side of the opening spans four rows.
  const mouthSide: number = 4;
  const mouthSpan: number = HUMAN_LIP_STATIONS.length - mouthSide / 2;
  const mouthLeft: number = HEAD_COLS / 2 - mouthSpan;
  const holes: readonly IQuadGridHole[] = [
    { id: "ear.left", r0: 19, r1: 33, c0: 5, c1: 9 },
    { id: "ear.right", r0: 19, r1: 33, c0: 55, c1: 59 },
    { id: "eye.left", r0: 29, r1: 37, c0: 11, c1: 27 },
    { id: "eye.right", r0: 29, r1: 37, c0: 37, c1: 53 },
    { id: "mouth", r0: 17, r1: 17 + mouthSide, c0: mouthLeft, c1: HEAD_COLS - mouthLeft },
    { id: "nostril.left", r0: 24, r1: 27, c0: 28, c1: 31 },
    { id: "nostril.right", r0: 24, r1: 27, c0: 33, c1: 36 },
    { id: "nose.tip", r0: 27, r1: 29, c0: 28, c1: 36 },
  ];

  // Dynamically anchor head grid rows and columns to the exact 3D physical positions of
  // neck, lips, nostrils, eyes (globe/lids), ears, and crown on `headSketch`.
  const halfHC: number = headCCount / 2;
  const sites = HUMAN_HEAD_SITES.landmarks;
  // A missing intersection with the sampled head gives no extent.
  // Keep its guide local to the anatomical attachment. The original
  // operand still participates in every solid and clearance query.
  function windowFor(
    name: "ear" | "lips" | "globe" | "lids", padding: number, right: boolean, neck: number = 0,
  ): IHeadWindow {
    const node: string = right ? name + ".right" : name;
    const feature: IHumanSkinSketch = sketches[node] ?? sketches[name]!;
    const found: IHeadWindow | undefined = findFeatureOnHead(
      headSketch, feature, padding, right, name === "globe" ? 2 : 0,
    );
    if (found && (name !== "ear" || (found.rMin > neck && found.rMin < found.rMax &&
        found.rMax < headRCount - 1 && found.cMax < halfHC))) return found;
    const [bottom, top, back, front] = name === "ear"
      ? [sites.mastoid, sites.frontotemporale, sites.mastoid, sites.jawSide] as const
      : name === "lips"
      ? [sites.sublabiale, sites.lipSide, sites.mouthSide, sites.stomion] as const
      : [sites.orbitale, sites.supraorbitale, sites.orbitSide, sites.noseRoot] as const;
    const column = (turn: number): number => {
      const bearing: number = turn > 180 ? turn - 360 : turn;
      return headSketch.bearings ? findRowByPlace(headSketch.bearings, bearing) : halfHC * (bearing + 90) / 180;
    };
    const extent: string = found
      ? `Rows ${found.rMin} to ${found.rMax}, columns ${found.cMin} to ${found.cMax} cannot enclose the ear between neck and crown.`
      : `No head samples inside the feature bounds with ${padding} mm padding.`;
    notes.push({
      node, contract: "a facial attachment has support on its own side of the head",
      detail: `${extent} Used the landmark interval ${bottom.place} to ${top.place} for the guide. Attachment unresolved.`,
    });
    return {
      rMin: findRowByPlace(headPlaces, bottom.place), rMax: findRowByPlace(headPlaces, top.place),
      cMin: column(back.direction), cMax: column(front.direction),
    };
  }
  const lipBox: IHeadWindow = windowFor("lips", 1, false);

  // First visible throat section. The two fold addresses are independent.
  const rHeadNeck: number = Math.min(
    Math.max(1, lipBox.rMin - 4),
    Math.max(1, findRowByPlace(headPlaces, 0.95)),
  );
  const lipR0: number = Math.max(rHeadNeck + 3, lipBox.rMin);
  const lipR1: number = Math.max(lipR0 + 1.5, lipBox.rMax);
  // The passage runs far behind the opening. Its dome and tilt
  // must never set the eyelid or cheek sampling. Locate the exterior
  // on the midline of the head, from the sill up to the upper tip.
  const noseRow = (height: number): number => {
    for (let i = Math.ceil(lipR1); i < headRCount - 1; ++i) {
      const y = headSketch.rows[i]![halfHC]![1];
      const next = headSketch.rows[i + 1]![halfHC]![1];
      if (next >= height && next > y) return i + Math.max(0, (height - y) / (next - y));
    }
    return lipR1;
  };
  const nosR0 = Math.max(lipR1 + 0.6, noseRow(sketches.columella!.rows[2]![0]![1]));
  const nosR1 = Math.max(nosR0 + 0.8, noseRow(sketches.nose!.rows[8]![0]![1]));
  const throat: number = findRowByPlace(headPlaces, HUMAN_HEAD_SITES.landmarks.cervical.place);
  const jaw: number = findRowByPlace(headPlaces, HUMAN_HEAD_SITES.landmarks.menton.place);
  const folds: [number, number][] = [];
  if (rHeadNeck < throat && throat < lipR0) folds.push([2, throat]);
  if (Math.max(rHeadNeck, throat) < jaw && jaw < lipR0) folds.push([9, jaw]);
  // Jaw and cheek refinement inserts unequal intervals. Interpolate
  // their material places before mixing the facial and auricular rails.
  function headStations(anchors: readonly (readonly [number, number])[]): Float64Array {
    return buildMonotonicMap(HEAD_ROWS, anchors.map(([course, row]) =>
      [course, sampleSketchStation(headPlaces, row)] as const));
  }
  // The paired drawings are each expressed in a left frame. Compare
  // them with their own half of the head before placing either rim.
  const anchors = (right: boolean) => {
    // The two posterior courses of a custom socket can extend well
    // beyond the analytic globe. Only its anterior wall seats a lid.
    const eyeBox: IHeadWindow = windowFor("globe", 2.5, right);
    const lidBox: IHeadWindow = windowFor("lids", 1, right);
    const earBox: IHeadWindow = windowFor("ear", 1.5, right, rHeadNeck);
    const eyeR0: number = Math.max(nosR1 + 0.6, Math.min(eyeBox.rMin, lidBox.rMin + 1));
    const eyeR1: number = Math.min(
      headRCount - 5,
      Math.max(eyeR0 + 2.0, Math.max(eyeBox.rMax, lidBox.rMax - 1)),
    );
    const crownMid: number = eyeR1 + 0.52 * (headRCount - 1 - eyeR1);
    const crown4: number = Math.max(crownMid + 0.5, headRCount - 4);
    const crown3: number = Math.max(crown4 + 0.3, headRCount - 3);
    const crown2: number = Math.max(crown3 + 0.3, headRCount - 2);
    const faceStations: Float64Array = headStations([
      [0, rHeadNeck],
      ...folds,
      [17, lipR0],
      [21, lipR1],
      [24, nosR0],
      [27, nosR1],
      [29, eyeR0],
      [37, eyeR1],
      [41, crownMid],
      [44, crown4],
      [45, crown3],
      [46, crown2],
      [HEAD_ROWS - 1, headRCount - 1],
    ]);

    const earC0: number = Math.max(1, earBox.cMin - 0.5);
    const earC1: number = Math.max(earC0 + 1.0, earBox.cMax + 0.5);
    const templeSpan: number = Math.max(1, lipBox.cMin - earC1);
    const earStations: Float64Array = headStations([
      [0, rHeadNeck],
      ...folds.filter(([, row]) => row < earBox.rMin),
      [19, earBox.rMin],
      [33, earBox.rMax],
      [HEAD_ROWS - 1, headRCount - 1],
    ]);
    const eyeC0: number = Math.max(earC1 + 1.2, Math.min(eyeBox.cMin - 1.0, lidBox.cMin + 0.4));
    const eyeC1: number = Math.min(
      halfHC - 3.2,
      Math.max(eyeC0 + 2.5, Math.max(eyeBox.cMax + 0.8, lidBox.cMax - 1.2)),
    );
    // Divide the span from the medial orbit to the midline evenly.
    const nosC0 = eyeC1 + (halfHC - eyeC1) / 5;
    const nosC1 = halfHC - (halfHC - eyeC1) / 5;
    const orbitCols: Float64Array = buildMonotonicMap(HEAD_COLS / 2 + 1, [
      [0, 0],
      [5, earC0],
      [9, earC1],
      [11, eyeC0],
      [27, eyeC1],
      [28, nosC0],
      [31, nosC1],
      [32, halfHC],
    ]);
    // The eye and mouth have different lateral extents. Leave a complete
    // cheek interval outside the most lateral point of the lip skirt.
    const mouthCols: Float64Array = buildMonotonicMap(HEAD_COLS / 2 + 1, [
      [0, 0],
      [5, earC0],
      [9, earC1],
      [mouthLeft, lipBox.cMin - 1],
      [HEAD_COLS / 2, halfHC],
    ]);
    const toRow = (station: number): number => findRowByPlace(headPlaces, station);
    const faceRows: Float64Array = Float64Array.from(faceStations, toRow);
    const earRows: Float64Array = Float64Array.from(earStations, toRow);
    return { faceStations, earStations, faceRows, earRows, orbitCols, mouthCols, earC1, eyeC0, templeSpan };
  };
  const leftAnchors = anchors(false);
  // A unilateral septal edit needs its own nasal columns. It does not
  // change the skull on which the ears and eye sockets are seated.
  const rightAnchors = !sketches["ear.right"] && !sketches["globe.right"] && !sketches["lids.right"] &&
    (central || isSelfSymmetricSketch(headSketch))
    ? leftAnchors : anchors(true);
  const columnAt = (table: Float64Array, c: number): number => {
    const lateral = Math.min(c, HEAD_COLS - c);
    const i = Math.floor(lateral);
    const col = i === lateral ? table[i]! : table[i]! + (lateral - i) * (table[i + 1]! - table[i]!);
    return c <= HEAD_COLS / 2 ? col : headCCount - col;
  };

  // A drawing without its fitted neck retains the sagittal midpoint.
  // A vertex average would give the dense facial grid too much weight.
  const poles: Float64Array = new Float64Array(6);
  sampleSketchInto(headSketch, rHeadNeck, 0, false, poles, 0);
  sampleSketchInto(headSketch, rHeadNeck, halfHC, false, poles, 3);
  const neckCenter: AutoMovieVector3Tuple = [
    (poles[0]! + poles[3]!) / 2,
    (poles[1]! + poles[4]!) / 2,
    (poles[2]! + poles[5]!) / 2,
  ];
  const neckProfile = sketches.trunk?.profile;
  const place: number | null | undefined = neckProfile?.placeOf?.(neckCenter);
  const frame = place === null || place === undefined ? undefined : neckProfile?.frame?.(place);
  const halfCols: number = HEAD_COLS / 2;
  // The throat and nape lie in different transported sections. Follow
  // the fitted ray at the departure and on both courses that supply the
  // head tangent. A fixed head column can turn across that ray.
  const centreAt = sketches.trunk?.neckCentre;
  const neckColumns = (right: boolean, row: number): Float64Array => {
    const columns: Float64Array = new Float64Array(halfCols + 1);
    columns[halfCols] = halfHC;
    const authored = (where: string): Float64Array => {
      notes.push({
        node: "neck", contract: "the seated head winds once around the fitted neck",
        detail: `No ordered ${right ? "right" : "left"} crossing at head row ${row}, ${where}. Kept the authored bearings.`,
      });
      for (let k: number = 1; k < halfCols; ++k)
        columns[k] = headSketch.bearings
          ? findRowByPlace(headSketch.bearings, k * 180 / halfCols - 90) : k * halfHC / halfCols;
      return columns;
    };
    const x: Float64Array = new Float64Array(halfHC + 1);
    const y: Float64Array = new Float64Array(halfHC + 1);
    const point: Float64Array = new Float64Array(3);
    for (let hc: number = 0; hc <= halfHC; ++hc) {
      sampleSketchInto(headSketch, row, right ? headCCount - hc : hc, false, point, 0);
      const skin: AutoMovieVector3Tuple = [point[0]!, point[1]!, point[2]!];
      // Beyond the atlas the last section continues along its axis.
      const station: number | undefined = centreAt && neckProfile?.placeOf
        ? neckProfile.placeOf(skin) ?? neckProfile.reach.to : undefined;
      const section = station === undefined ? frame : neckProfile?.frame?.(station);
      const origin = station === undefined ? neckCenter : centreAt!(station);
      const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(skin, origin);
      const side: number = (right ? -1 : 1) * (section ? AutoMovieGeometrySolidVector.dot(ray, section.side) : ray[0]);
      x[hc] = hc === 0 || hc === halfHC ? 0 : side;
      y[hc] = section ? AutoMovieGeometrySolidVector.dot(ray, section.front) : ray[2];
      // A reversal between two requested rays can escape a search for
      // their first crossings. Check every source chord in its own half.
      if ((hc > 0 && hc < halfHC && side <= 0) ||
        (hc > 0 && x[hc - 1]! * y[hc]! <= y[hc - 1]! * x[hc]!))
        return authored(`source column ${hc}`);
    }
    // Intersect each ray with the first advancing chord in the common
    // section coordinates. The chord fraction is the source column fraction.
    let high: number = 1;
    for (let c: number = 1; c < halfCols; ++c) {
      const { sin, cos } = turnHumanSection(c * 180 / halfCols - 90);
      const across = (i: number): number => y[i]! * cos - x[i]! * sin;
      while (high < halfHC && across(high) < 0) ++high;
      const before: number = across(high - 1);
      const after: number = across(high);
      const column: number = before < 0 && after >= 0 ? high - 1 + before / (before - after) : 0;
      if (column <= columns[c - 1]! || column >= halfHC)
        return authored(`bearing ${c * 180 / halfCols - 90} degrees`);
      columns[c] = column;
    }
    return columns;
  };
  const collar = (right: boolean, rows: Float64Array): Float64Array[] => {
    const lower = neckColumns(right, rHeadNeck);
    return centreAt && rHeadNeck < throat && throat < lipR0
      ? [lower, neckColumns(right, rows[1]!), neckColumns(right, rows[2]!)]
      : [lower, lower, lower];
  };
  const leftNeck = collar(false, leftAnchors.faceRows);
  const rightNeck = central ? leftNeck : collar(true, rightAnchors.faceRows);

  const ptBuf = new Float64Array(6);
  const addBase = (r: number, c: number, sample: INasalSample): number => {
    const lateral = Math.min(c, HEAD_COLS - c);
    const [source, row, bearing] = sample;
    // The two buried tip sections overlap the dorsal loft at rows 7–8.
    const part = source === "nose" && row >= 9 ? "noseTip" : source;
    const section = part === "noseTip" ? row - 7 : row;
    const right = c > halfCols;
    const name = right && part === "noseWing" ? "noseWing.right" : part;
    const sketch = sketches[name] ?? sketches[part]!;
    const share: number = bearing / sketch.rows[0]!.length;
    const phase: number = right && part !== "noseWing" ? ((part === "columella" ? 1.5 : 1) - share) % 1 : share;
    // Paired wings have a left drawing on each side. The septum and
    // lobule are complete rings with their own right-hand columns.
    if (right && part !== "noseWing" && !central)
      sampleSketchInto(sketch, section, phase * sketch.rows[0]!.length, false, ptBuf, 0);
    else sampleSketchInto(sketch, section, bearing, right, ptBuf, 0);
    if (r === 24 && lateral === 30) {
      // The sill lies halfway from the foot of the columella
      // to the lower margin of the wing, behind the opening.
      const wing = (right ? sketches["noseWing.right"] : undefined) ?? sketches.noseWing!;
      sampleSketchInto(wing, 2.4, 6, right, ptBuf, 3);
      for (let i = 0; i < 3; ++i) ptBuf[i] = (ptBuf[i]! + ptBuf[i + 3]!) / 2;
    }
    return builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, partIndex.get(name)!, section, phase);
  };

  const noseCentres: Map<number, AutoMovieVector3Tuple> = new Map();
  const { grid: headGrid, bottomLoop, topLoop, holeLoops } = builder.buildCylinderGrid(
    HEAD_ROWS,
    HEAD_COLS,
    holes,
    (r, c): number => {
      const lateral: number = Math.min(c, HEAD_COLS - c);
      const { faceStations, earStations, faceRows, earRows, orbitCols, mouthCols, earC1, eyeC0, templeSpan } =
        c <= halfCols ? leftAnchors : rightAnchors;
      const sample = NASAL_BASE[r - 24]?.[lateral - 26];
      if (sample !== undefined) return addBase(r, c, sample);
      // Keep the cervical meridian on its own bearing through the throat.
      // The forehead and ear use much denser columns than the nape. Turn
      // towards them over the full exposed span up to the lip attachment.
      const advance = Math.max(0, Math.min(1, (r - 2) / 15));
      const colBlend = advance * advance * (3 - 2 * advance);
      // Change grids from the jaw to the lower lip and back by the upper nostril rim.
      const mouthWeight: number = Math.max(0, Math.min(1, (r - 10) / 7, (27 - r) / 6));
      const mouthCol = columnAt(mouthCols, c);
      // Fade the lip grid across the cheek. Keep both nasal rails at their
      // original columns so a mouth edit cannot move the columella.
      const cheek: number = Math.max(0, Math.min(1, (28 - lateral) / (28 - mouthLeft)));
      const headCol = columnAt(orbitCols, c);
      const neckColMap: Float64Array = (c <= halfCols ? leftNeck : rightNeck)[Math.min(2, r)]!;
      const neckCol = columnAt(neckColMap, c);
      const faceCol: number = headCol + mouthWeight * cheek * (mouthCol - headCol);
      let colF: number = neckCol + colBlend * (faceCol - neckCol);
      // Interpolate azimuth, not the ordinal of a tightly clustered
      // facial column. The jaw still spans a full half turn at row 9.
      if (headSketch.bearings && r > 2 && r < 17) {
        const angles = headSketch.bearings;
        const jaw = 180 * lateral / halfCols - 90;
        const start = r < 9 ? sampleSketchStation(angles, neckColMap[lateral]!) : jaw;
        const end = r < 9 ? jaw : sampleSketchStation(angles, Math.min(faceCol, headCCount - faceCol));
        const u = r < 9 ? (r - 2) / 7 : (r - 9) / 8;
        const source = findRowByPlace(angles, start + u * (end - start));
        colF = c > halfCols ? headCCount - source : source;
      }
      if (r >= 23 && r <= 28 && lateral > 11 && lateral <= 25) {
        // Give the flared wing its full breadth before turning into
        // the cheek. Fade the displacement to zero at the temple.
        const spread = (lateral - 11) / 14 * Math.max(0, orbitCols[25]! - 0.8 * halfHC);
        colF += c > halfCols ? spread : -spread;
      }
      // Align the side of the skull to the auricle's lower and upper
      // attachments. Fade in sketch coordinates after changing azimuth.
      // Fading by grid index twists the temple when the cheek narrows.
      const bearing: number = Math.min(colF, headCCount - colF);
      const side: number = Math.max(0, Math.min(1, (lipBox.cMin - bearing) / templeSpan));
      // The upper auricular root ends at row 33. Release that constraint
      // across the vault instead of carrying a two-column step to the brow.
      const top = Math.max(0, Math.min(1, (r - 33) / (37 - 33)));
      const nape = earC1 * (1 - top * top * (3 - 2 * top));
      const temple: number = Math.max(0, Math.min(1, (eyeC0 - bearing) / (eyeC0 - nape)));
      const cheekToOrbit: number = Math.max(0, Math.min(1, (r - 20) / 4));
      const earWeight = Math.max(0, Math.min(1, (r - 9) / 10)) * (side + cheekToOrbit * (temple - side));
      const sill = r === 23 && lateral >= 27;
      let station: number = sill
        ? 0.5 * (faceStations[22]! + faceStations[23]!)
        : faceStations[r]! + earWeight * (earStations[r]! - faceStations[r]!);
      const rowF: number = station === faceStations[r] ? faceRows[r]!
        : station === earStations[r] ? earRows[r]! : findRowByPlace(headPlaces, station);
      const share: number = colF / headCCount;
      sampleSketchInto(headSketch, rowF, colF, false, ptBuf, 0);
      let px: number = ptBuf[0]!;
      let py: number = ptBuf[1]!;
      let pz: number = ptBuf[2]!;
      let owner: number = headOwner;
      let outShare: number = share;

      if (sill) {
        sampleSketchInto(headSketch, faceRows[22]!, colF, false, ptBuf, 0);
        py = Math.min(py, ptBuf[1]! + widths.nose / 2);
      }
      // The cheek and bridge have different station planes. Select the
      // exposed operand on the actual nasal radius before rounding.
      if (r >= 29 && r <= 36 && lateral >= 28) {
        const section: number = 36 - r;
        const nose: IHumanSkinSketch = sketches.nose!;
        const column: number = (halfCols - c) * 0.9;
        sampleSketchInto(nose, section, column, false, ptBuf, 0);
        const point: AutoMovieVector3Tuple = [ptBuf[0]!, ptBuf[1]!, ptBuf[2]!];
        let centre: AutoMovieVector3Tuple | undefined = noseCentres.get(section);
        if (!centre) {
          centre = sketchRingCenter(nose, section);
          noseCentres.set(section, centre);
        }
        const wall = sections && readHumanJoinWall(sections, centre, point);
        const visible: boolean = wall ? wall.part === "nose" : sections
          ? sections.field(point).part === "nose" : point[2] > pz;
        if (visible) {
          [px, py, pz] = wall?.point ?? point;
          owner = partIndex.get("nose")!;
          const source: number = wall?.reading.station ?? section;
          station = nose.places ? sampleSketchStation(nose.places, source) : source;
          const phase: number = wall?.reading.share ?? column / nose.rows[0]!.length;
          outShare = phase < 0 ? 1 + phase : phase;
        }
      }

      return builder.addVertexXYZ(px, py, pz, owner, station, outShare);
    },
    true,
    (r, c) => {
      // The orbit and ear consume most of the temporal arc. Continue
      // the remaining meridians over the brow and the dorsal sidewall.
      const arc = Math.min(c, HEAD_COLS - 1 - c);
      return (r >= 19 && r <= 42 && arc >= 9 && arc <= 10)
        || (r >= 29 && r <= 37 && arc >= 27);
    },
  );
  // Where the tip meets a nostril, all incident grid cells were
  // reserved. Both patches need the same vertex on their boundary.
  for (const r of [27, 28]) {
    for (let c = 29; c <= 35; ++c) {
      const i = r * HEAD_COLS + c;
      if (headGrid[i]! >= 0) continue;
      const lateral = Math.min(c, HEAD_COLS - c);
      headGrid[i] = addBase(r, c, NASAL_BASE[r - 24]![lateral - 26]!);
    }
  }
  const opening = holeLoops.get("nostril.left")!;
  for (let k = 4; k <= 5; ++k) opening[k] = headGrid[27 * HEAD_COLS + 25 + k]!;
  // Register exact sagittal mirror pairs across the 64-column head grid.
  for (let r: number = 0; r < HEAD_ROWS; ++r) {
    for (let c: number = 0; c <= HEAD_COLS / 2; ++c) {
      const mc: number = (HEAD_COLS - c) % HEAD_COLS;
      const a: number = headGrid[r * HEAD_COLS + c]!;
      const b: number = headGrid[r * HEAD_COLS + mc]!;
      if (a >= 0 && b >= 0) {
        builder.pairMirror(a, b);
        if (neckCollarVertices !== undefined && r <= 3) {
          neckCollarVertices[r * HEAD_COLS + c] = a;
          neckCollarVertices[r * HEAD_COLS + mc] = b;
        }
        // Keep the alare, sill, columella and dorsal ridge fixed.
        // The exposed return between them joins the cheek.
        const fixedNose =
          r === 25 && c === 26 ||
          r === 24 && c >= 28 ||
          r >= 24 && r <= 28 && c >= 30 ||
          r >= 29 && r <= 34 && c >= 29;
        if (!fixedNose && r >= 22 && r <= 37 && c >= 25) {
          seamVertices.add(a);
          seamVertices.add(b);
        }
        // Smooth the 1-ring halo outside the eye and mouth openings so head skin flows flush into lids/lips!
        const nearEyeHalo: boolean =
          (r === 28 || r === 38) && c >= 10 && c <= 28 ||
          (c === 10 || c === 28) && r >= 28 && r <= 38;
        const nearMouthHalo: boolean =
          (r === 16 || r === 22) && c >= mouthLeft - 1 && c <= HEAD_COLS / 2 ||
          c === mouthLeft - 1 && r >= 16 && r <= 22;
        // The posterior neck turns under the jaw before the cheek grid
        // takes over. Include that transition in the existing seam pass.
        const nearJaw: boolean = r >= 2 && r <= 7 && c < mouthLeft;
        if (nearEyeHalo || nearMouthHalo || nearJaw) {
          seamVertices.add(a);
          seamVertices.add(b);
        }
      }
    }
  }

  for (const [row] of folds) {
    builder.recordBoundary(row === 2 ? "throat" : "jaw",
      Array.from(headGrid.subarray(row * HEAD_COLS, (row + 1) * HEAD_COLS)));
  }
  // The outer pole of wing section two is the measured alare in
  // drawHumanNose. Preserve the two actual occurrences even when the
  // upper groove or the free blade has different right-side supports.
  const alare = headGrid[25 * HEAD_COLS + 26]!;
  builder.recordPath("alare", [alare]);
  builder.recordPath("alare.right", [builder.getMirror(alare)]);
  // The lower turn of the lobule and the section just above its
  // foremost point each fall between two grid rows. Carry both to
  // the existing side walls, terminating the extra rail at each side.
  const nasalTriangle = (a: number, b: number, c: number): void => {
    builder.addTri(a, b, c);
    builder.addTri(builder.getMirror(a), builder.getMirror(c), builder.getMirror(b));
  };
  for (const r of [27, 28]) {
    const section = r === 27 ? 3 : 8;
    const spread = r === 27 ? 1.5 : 1.1;
    const part = r === 27 ? "noseTip" : "nose";
    const nose = sketches[part]!;
    const owner = partIndex.get(part)!;
    let previous = -1;
    for (let c = 29; c <= halfCols; ++c) {
      const bearing = (halfCols - c) * spread;
      sampleSketchInto(nose, section, bearing, false, ptBuf, 0);
      const x = ptBuf[0]!;
      const y = ptBuf[1]!;
      const z = ptBuf[2]!;
      const share = bearing / nose.rows[0]!.length;
      const v = builder.addVertexXYZ(x, y, z, owner, section, share);
      if (c === halfCols) {
        builder.pairMirror(v, v);
        // The middle turn of the lobule is split at its forward pole.
        if (part === "noseTip") builder.recordPath("pronasale", [v]);
      }
      else {
        sampleSketchInto(nose, section, -bearing, false, ptBuf, 0);
        builder.pairMirror(v, builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, owner, section, (1 - share) % 1));
      }
      const lower = r * HEAD_COLS + c;
      const upper = lower + HEAD_COLS;
      const a = headGrid[lower - 1]!;
      const b = headGrid[upper - 1]!;
      if (previous === -1) nasalTriangle(a, b, v);
      else {
        nasalTriangle(a, previous, v);
        nasalTriangle(previous, b, v);
      }
      nasalTriangle(a, v, headGrid[lower]!);
      nasalTriangle(b, headGrid[upper]!, v);
      previous = v;
    }
  }

  const crownPos: AutoMovieVector3Tuple = headSketch.end
    ? [headSketch.end[0], headSketch.end[1], headSketch.end[2]]
    : sketchRingCenter(headSketch, headRCount - 1, false);
  const crownApex: number = builder.addVertex({
    pos: crownPos,
    owner: headOwner,
    station: headPlaces[headPlaces.length - 1] ?? headRCount - 1,
    share: 0,
  });
  builder.pairMirror(crownApex, crownApex);
  builder.capLoop(topLoop, crownApex);

  // 1. Stitch Left & Right Eyes (48-station lids with true supratarsal crease c=5 + globe pocket).
  const symmetricEyes: boolean = rightAnchors === leftAnchors;
  const eyeSides: readonly ("left" | "right")[] = symmetricEyes ? ["left"] : ["left", "right"];
  for (const side of eyeSides) {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    const isRight: boolean = side === "right";
    const lidsSketch: IHumanSkinSketch =
      (isRight ? sketches["lids.right"] : undefined) ?? sketches.lids!;
    const globeSketch: IHumanSkinSketch =
      (isRight ? sketches["globe.right"] : undefined) ?? sketches.globe!;
    // Every `.right` sketch is authored in left space, so reflect unconditionally when `isRight`!
    const mirrorX: boolean = isRight;
    const mirrorGlobe: boolean = isRight;
    const lidsOwner: number = partIndex.get(isRight ? "lids.right" : "lids")!;
    const globeOwner: number = partIndex.get(isRight ? "globe.right" : "globe")!;

    const leftLoop: number[] = holeLoops.get("eye.left")!;
    const holeLoop: number[] = isRight ? builder.beginRightRegion(leftLoop) : leftLoop;
    const m: number = holeLoop.length; // 48 === HUMAN_LID_RING.stations
    const lidsR: number = lidsSketch.rows.length;
    const lidsC: number = lidsSketch.rows[0]!.length;

    // Compute exact cumulative mean-section-length chart phase around the closed 20-point cycle
    // (matching `sampleLoftCharts.ts`: col 0 = 0.000, col 2 rounded front edge ~= 0.035 = HUMAN_LID_RING.front!).
    const lidColPhase: Float64Array = new Float64Array(lidsC);
    {
      const stepLens: Float64Array = new Float64Array(lidsC);
      let totalCycleLen: number = 0;
      for (let c: number = 0; c < lidsC; ++c) {
        const cn: number = (c + 1) % lidsC;
        let sumD: number = 0;
        for (let r: number = 0; r < lidsR; ++r) {
          const p0 = lidsSketch.rows[r]![c]!;
          const p1 = lidsSketch.rows[r]![cn]!;
          sumD += AutoMovieGeometryMath.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
        }
        stepLens[c] = sumD / lidsR;
        totalCycleLen += stepLens[c]!;
      }
      let acc: number = 0;
      for (let c: number = 0; c < lidsC; ++c) {
        lidColPhase[c] = totalCycleLen > 1e-9 ? acc / totalCycleLen : c / lidsC;
        acc += stepLens[c]!;
      }
    }
    builder.setColumnPhases(lidsOwner, lidColPhase);
    if (symmetricEyes) builder.setColumnPhases(mirrorOwner(lidsOwner), lidColPhase);

    // Columns of drawHumanLids: 0=back, 1=mid-margin, 2=rounded front margin, 3=skin[0](0.045),
    // 4=skin[1](0.115), 5=skin[2](CLOSE=0.188 CREASE!), 6=skin[3](0.235 upper fold wall),
    // 7..11=preseptal/orbital skin, 12=skin[9](0.88 head-shared rim), 13=skin[10](1.0 outer edge).
    // The outer side of the aperture rises through eight edges. The
    // canthus lies between the last lower and first upper stations,
    // and the inner canthus lies exactly half a circuit away. The hole
    // is traversed opposite to the anatomical lid ring.
    const temporal: number = (holes[2]!.r1 - holes[2]!.r0) / 2 - 1;
    const stationAt = (k: number): number => (temporal + m - k) % m;
    const skirt = Array.from({ length: m }, (_, k) => {
      const trims = lidsSketch.lidJoin;
      if (!trims?.length) return undefined;
      const station = stationAt(k) * trims.length / m;
      const i = Math.floor(station);
      const a = trims[i]!;
      if (i === station) return a;
      const b = trims[(i + 1) % trims.length]!;
      return {
        inner: a.inner + (station - i) * (b.inner - a.inner),
        outer: a.outer + (station - i) * (b.outer - a.outer),
      };
    });
    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    // Seat orbital hole rim flush with lids outer shared skirt (c=13), using declared widths.lids blend.
    const skirtCol: number = Math.min(lidsC - 1, 13);
    for (let k: number = 0; k < m; ++k) {
      const stationF: number = stationAt(k) * lidsR / m;
      const join = skirt[k];
      sampleSketchInto(lidsSketch, stationF, join?.outer ?? skirtCol, mirrorX, ptBuf, 0);
      const hp = holePts[k]!;
      const gap: number = AutoMovieGeometryMath.hypot(
        hp[0] - ptBuf[0]!, hp[1] - ptBuf[1]!, hp[2] - ptBuf[2]!,
      );
      const width: number = (isRight ? rightWidths : widths).lids;
      const w: number = join ? 1 : gap / (gap + width);
      const bx: number = hp[0] + w * (ptBuf[0]! - hp[0]);
      const by: number = hp[1] + w * (ptBuf[1]! - hp[1]);
      const bz: number = hp[2] + w * (ptBuf[2]! - hp[2]);
      builder.setPositionXYZ(holeLoop[k]!, bx, by, bz);
      holePts[k] = [bx, by, bz];
      const mv: number = builder.getMirror(holeLoop[k]!);
      if (symmetricEyes && mv >= 0) builder.setPositionXYZ(mv, -bx, by, bz);
      seamVertices.add(holeLoop[k]!);
    }

    // The annulus between the two trim curves is shared with the cheek.
    // Give it one interior course. Its physical handles come from outside
    // the socket and inside the exposed skirt on the same lid meridian.
    const collar: number[] = [];
    for (let k: number = 0; k < m; ++k) {
      const source: number = stationAt(k) * lidsR / m;
      const join = skirt[k];
      const column: number = join ? (join.inner + join.outer) / 2 : skirtCol - 0.5;
      sampleSketchInto(lidsSketch, source, column, mirrorX, ptBuf, 0);
      collar.push(builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, lidsOwner,
        stationAt(k) * HUMAN_LID_RING.stations / m, builder.columnPhase(lidsOwner, (skirtCol - 0.5) / lidsC)));
    }
    builder.stitchLoops(holeLoop, collar);
    builder.recordBoundary(isRight ? "lid.join.right" : "lid.join", collar.map((_, s) => collar[stationAt(s)]!));
    // Keep the crease, pretarsal profile and both margin edges distinct.
    const lidSteps: readonly number[] = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    let prevLoop: number[] = collar;
    let midMargin: number[] = [];
    for (let s: number = 0; s < lidSteps.length; ++s) {
      const colF: number = Math.min(lidsC - 1, lidSteps[s]!);
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const stationF: number = stationAt(k) * lidsR / m;
        const join = skirt[k];
        const fold = join ? Math.min(6, (join.inner + 5) / 2) : 6;
        const column = join && colF >= 6 ? fold + (colF - 6) * (join.inner - fold) / 6 : colF;
        // The exposed material columns keep their common 48-station
        // chart even when the anatomical cut trims each ray differently.
        const colPhase = lidColPhase[colF]!;
        sampleSketchInto(lidsSketch, stationF, column, mirrorX, ptBuf, 0);
        const outStation: number = stationAt(k) * HUMAN_LID_RING.stations / m;
        nextLoop[k] = builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, lidsOwner, outStation, colPhase);
        if (column !== colF) builder.setTrimSeed(nextLoop[k]!, [ptBuf[0]!, ptBuf[1]!, ptBuf[2]!]);
        if (s === 1) {
          const rim: number = holeLoop[k]!;
          fitHumanJoin(builder, builder.outsidePoint(rim) ?? holePts[k]!, rim,
            [collar[k]!], prevLoop[k]!, builder.getPosition(nextLoop[k]!), isRight ? "orbit.right" : "orbit");
        }
        if (s === 0) seamVertices.add(nextLoop[k]!);
      }
      if (colF === 0 || colF === 2 || colF === 5 || colF === 12) {
        const name: string = colF === 0 ? "back" : colF === 2 ? "front" : colF === 5 ? "crease" : "skirt";
        builder.recordBoundary(`lid.${name}${isRight ? ".right" : ""}`,
          nextLoop.map((_, s) => nextLoop[stationAt(s)]!));
      }
      if (colF === 1) midMargin = nextLoop;
      builder.stitchLoops(prevLoop, nextLoop);
      prevLoop = nextLoop;
    }

    // The margin meets different latitudes of the pocket at the corners
    // and above and below the cornea. Continue each meridian from its own
    // latitude to the equator instead of inserting a full anterior ring.
    const eqRow: number = 2;
    // Keep the measured eye fixed when a custom socket moves its rear
    // pole. The temporal pocket also makes a ring centroid unsuitable.
    const back: AutoMovieVector3Tuple = globeSketch.start!;
    const socket: AutoMovieVector3Tuple = globeSketch.socketCentre ??
      [back[0], back[1], globeSketch.rows[eqRow]![0]![2]];
    const gcx: number = mirrorGlobe ? -socket[0] : socket[0];
    const gcy: number = socket[1];
    const gcz: number = socket[2];
    const globeCentre: AutoMovieVector3Tuple = [gcx, gcy, gcz];
    const globePart: string = isRight ? "globe.right" : "globe";
    const marginPts: AutoMovieVector3Tuple[] = prevLoop.map((v) => builder.getPosition(v));
    const backMargin: number[] = prevLoop;
    const globeCols: Float64Array = alignSketchColumnsToLoop(globeSketch, eqRow, marginPts, mirrorGlobe);
    // Every anterior guide follows one ray from its own lid margin
    // to the same equatorial sample. Evaluate both endpoints once.
    const equator: Float64Array = new Float64Array(3 * m);
    const radii: Float64Array = new Float64Array(2 * m);
    for (let k: number = 0; k < m; ++k) {
      const offset: number = 3 * k;
      sampleSketchInto(globeSketch, eqRow, globeCols[k]!, mirrorGlobe, equator, offset);
      const [mx, my, mz] = marginPts[k]!;
      radii[2 * k] = AutoMovieGeometryMath.hypot(mx - gcx, my - gcy, mz - gcz);
      radii[2 * k + 1] = AutoMovieGeometryMath.hypot(
        equator[offset]! - gcx, equator[offset + 1]! - gcy, equator[offset + 2]! - gcz,
      );
    }
    // The rear rings are 30 degrees apart. Their chords cut through the
    // tear film on a 12 mm globe. Bisect each arc, including the polar
    // cap, and lift its midpoint by the inverse cosine of 15 degrees.
    const midpointScale: number = Math.sqrt(6) - Math.sqrt(2);
    // Match the six intervals of the rear hemisphere. A coarser front
    // strip cuts through the edge of the corneal dome between its rings.
    const frontRows: number = 6;
    for (let i: number = 1; i <= frontRows + 2 * eqRow + 1; ++i) {
      const rear: number = Math.max(0, i - frontRows);
      const row: number = eqRow - rear / 2;
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const col: number = globeCols[k]!;
        if (rear) sampleSketchInto(globeSketch, row, col, mirrorGlobe, ptBuf, 0);
        const coordinates: Float64Array = rear ? ptBuf : equator;
        const offset: number = rear ? 0 : 3 * k;
        let x: number = coordinates[offset]!;
        let y: number = coordinates[offset + 1]!;
        let z: number = coordinates[offset + 2]!;
        if (i < frontRows) {
          const [mx, my, mz] = marginPts[k]!;
          const t: number = i / frontRows;
          const dx: number = mx + t * (x - mx) - gcx;
          const dy: number = my + t * (y - my) - gcy;
          const dz: number = mz + t * (z - mz) - gcz;
          const radius: number = (1 - t) * radii[2 * k]! + t * radii[2 * k + 1]!;
          const scale: number = radius / AutoMovieGeometryMath.hypot(dx, dy, dz);
          x = gcx + scale * dx;
          y = gcy + scale * dy;
          z = gcz + scale * dz;
        } else if (rear % 2 !== 0) {
          if (row < 0) {
            x = (x + (mirrorGlobe ? -back[0] : back[0])) / 2;
            y = (y + back[1]) / 2;
            z = (z + back[2]) / 2;
          }
          x = gcx + midpointScale * (x - gcx);
          y = gcy + midpointScale * (y - gcy);
          z = gcz + midpointScale * (z - gcz);
        }
        const station: number = i < frontRows ? eqRow + frontRows - i : Math.max(0, row);
        // An oblate globe and the tear pocket have distinct radii. Use
        // the latitude only to choose a ray, then take its first cut wall.
        const guide: AutoMovieVector3Tuple = [x, y, z];
        const wall = sections && readHumanJoinWall(sections, globeCentre, guide, globePart);
        const reading = wall?.reading;
        nextLoop[k] = builder.addVertex({
          pos: wall?.point ?? guide, owner: globeOwner,
          station: globeSketch.places
            ? sampleSketchStation(globeSketch.places, reading?.part === globePart ? reading.station : station)
            : reading?.part === globePart ? reading.station : station,
          share: reading?.part === globePart ? reading.share : col / globeSketch.rows[0]!.length,
        });
      }
      if (i === 1) builder.recordBoundary(isRight ? "socket.right" : "socket", nextLoop);
      if (i === 2) registerHumanRim(builder, isRight ? "socket.right" : "socket",
        midMargin, backMargin, prevLoop, nextLoop);
      builder.stitchLoops(prevLoop, nextLoop);
      prevLoop = nextLoop;
    }
    const globeApex: number = builder.addVertexXYZ(
      mirrorGlobe ? -back[0] : back[0], back[1], back[2], globeOwner, globeSketch.places?.[0] ?? 0, 0,
    );
    builder.capLoop(prevLoop, globeApex);

    if (symmetricEyes) builder.mirrorRegion(vStart, tStart, mirrorOwner);
    else if (isRight) builder.endRightRegion();
  }

  // Follow the same lateral stations from the vermilion into the vestibule.
  {
    const lipsSketch: IHumanSkinSketch = sketches.lips!;
    const slitSketch: IHumanSkinSketch = sketches.lipSlit!;
    const sacSketch: IHumanSkinSketch = sketches["mouth.sac"]!;
    const lipsOwner: number = partIndex.get("lips")!;
    const slitOwner: number = partIndex.get("lipSlit")!;
    const sacOwner: number = partIndex.get("mouth.sac")!;

    // Rotate the grid boundary to begin at the left commissure and traverse
    // the upper margin first. Its reflection now fixes both midline vertices.
    const boundary: number[] = holeLoops.get("mouth")!;
    const holeLoop: number[] = boundary.slice(mouthSide / 2).concat(boundary.slice(0, mouthSide / 2));
    const m: number = holeLoop.length;
    const half: number = m / 2;
    const middle: number = half / 2;
    const lipsMid: number = (lipsSketch.rows.length - 1) / 2;
    const slitMid: number = (slitSketch.rows.length - 1) / 2;
    const sacR: number = sacSketch.rows.length;
    const contactCol: number = (lipsSketch.rows[0]!.length - 4) / 2;
    const pairRingMirror = (ring: readonly number[]): void => {
      for (let k: number = 0; k < m; ++k) {
        const partner: number = (half + m - k) % m;
        if (k <= partner) builder.pairMirror(ring[k]!, ring[partner]!);
      }
    };

    // The slit terminates between the last common station and the first
    // additional lip station. Interpolate that location on the contact line.
    const corner = (side: number, pole: AutoMovieVector3Tuple): number => {
      const last: number = lipsMid + side * slitMid;
      const x0: number = lipsSketch.rows[last]![contactCol]![0];
      const x1: number = lipsSketch.rows[last + side]![contactCol]![0];
      if (x1 === x0) {
        notes.push({
          node: "lips", contract: "the slit ends between consecutive lip sections",
          detail: `Both sections at the ${side > 0 ? "left" : "right"} corner have the same lateral position ${x0} mm.`,
        });
        return slitMid;
      }
      return slitMid + (pole[0] - x0) / (x1 - x0);
    };
    const leftCorner: number = corner(1, slitSketch.end!);
    const rightCorner: number = corner(-1, slitSketch.start!);
    const lipStations: Float64Array = new Float64Array(m);
    const lipPhases: Float64Array = new Float64Array(m);
    const sampleLipLoopBuf = (depth: number, out: Float64Array): void => {
      // Fan out only on the surrounding skin. From the last point before
      // the vermilion border to the seal, follow each drawn section so
      // the philtral columns end at the two peaks of the bow.
      const fan: number = Math.max(0, 1 - depth * contactCol / 4);
      for (let k: number = 0; k < m; ++k) {
        const side: number = middle - Math.min(k, m - k);
        const atCorner: boolean = Math.abs(side) === middle;
        const end: number = side > 0 ? leftCorner : rightCorner;
        // The outer skin extends beyond the slit. The two side rails follow
        // the dimple into the common endpoints of the opposing margins.
        const station: number = lipsMid + (atCorner
          ? Math.sign(side) * (end + (1 - depth) * (lipsMid - end))
          : side * (1 + (lipsMid / middle - 1) * fan));
        const column: number = atCorner ? contactCol : contactCol * (k < half ? depth : 2 - depth);
        lipStations[k] = station;
        lipPhases[k] = column / lipsSketch.rows[0]!.length;
        sampleSketchInto(lipsSketch, station, column, false, out, k * 3);
      }
    };
    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    const outerLipBuf: Float64Array = new Float64Array(m * 3);
    sampleLipLoopBuf(0, outerLipBuf);

    // Seat the mouth on the measured skirt. The exterior longitudinal
    // tangent comes from the neighbouring cheek, outside the cut.
    for (let k: number = 0; k < m; ++k) {
      const lo: number = k * 3;
      const hp = holePts[k]!;
      const dx: number = outerLipBuf[lo]! - hp[0];
      const dy: number = outerLipBuf[lo + 1]! - hp[1];
      const dz: number = outerLipBuf[lo + 2]! - hp[2];
      const gap: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      const t: number = gap / (gap + widths.lips);
      builder.setPositionXYZ(holeLoop[k]!, hp[0] + t * dx, hp[1] + t * dy, hp[2] + t * dz);
    }

    // Keep the roll at 52% and 86% of the way from border to contact.
    // Skipping either cuts across the curve by more than 0.1 mm on an
    // adult lip. The last 5% sample lies on the short chord into the seal.
    const lipColumns: readonly number[] = [1, 3, 4, 5, 6, 7, 8, 9, 10, contactCol];
    const cheekRings: number[][] = [];
    const lipRingBuf: Float64Array = new Float64Array(m * 3);
    let prevLoop: number[] = holeLoop;
    for (let d: number = 0; d < lipColumns.length; ++d) {
      const t: number = lipColumns[d]! / contactCol;
      sampleLipLoopBuf(t, lipRingBuf);
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const lo: number = k * 3;
        nextLoop[k] = builder.addVertexXYZ(
          lipRingBuf[lo]!, lipRingBuf[lo + 1]!, lipRingBuf[lo + 2]!, lipsOwner, lipStations[k]!, lipPhases[k]!,
        );
      }
      pairRingMirror(nextLoop);
      if (d < 3) cheekRings.push(nextLoop);
      // Opposing margins meet at the same contact point. Both diagonals
      // beside a commissure must run to its inner vertex, or the upper and
      // lower sheets emit coincident triangles along the closing seam.
      for (let k: number = 0; k < m; ++k) {
        const j: number = (k + 1) % m;
        const a: number = prevLoop[k]!;
        const b: number = prevLoop[j]!;
        const c: number = nextLoop[j]!;
        const d: number = nextLoop[k]!;
        if (k % half === 0) {
          builder.addTri(a, b, d);
          builder.addTri(b, c, d);
        } else if (j % half === 0) {
          builder.addTri(a, b, c);
          builder.addTri(a, c, d);
        } else builder.addQuad(a, b, c, d);
      }
      prevLoop = nextLoop;
    }

    for (let k: number = 0; k < m; ++k) {
      const rim: number = holeLoop[k]!;
      fitHumanJoin(builder, builder.outsidePoint(rim) ?? holePts[k]!, rim, [cheekRings[0]![k]!],
        cheekRings[1]![k]!, builder.getPosition(cheekRings[2]![k]!), "mouth");
    }
    // These are two ordered sheets. Only the commissures share IDs.
    const recordSheets = (name: string, loop: number[]): void => {
      builder.recordPath(`${name}.upper`, loop.slice(0, half + 1));
      builder.recordPath(`${name}.lower`, [loop[0]!, ...loop.slice(half).reverse()]);
    };
    recordSheets("lip", prevLoop);

    const lining = intersectHumanSkinStrip(sacSketch, "entry");
    const { courses: channels, entries } = traceHumanSlit(slitSketch, m, lining);
    let approach: number[] = prevLoop;
    for (const course of channels) {
      const nextLoop = course.map(({ point, station, share }) =>
        builder.addVertex({ pos: point, owner: slitOwner, station, share }));
      pairRingMirror(nextLoop);
      builder.stitchLoops(prevLoop, nextLoop);
      if (course === channels[0]) recordSheets("slit", nextLoop);
      approach = prevLoop;
      prevLoop = nextLoop;
    }

    const vestibule = traceHumanVestibule(sacSketch, slitSketch, lining, entries,
      prevLoop.map((v) => builder.getPosition(v)), notes, sections?.accuracyMm);
    const slitEnd: number[] = prevLoop;
    const intervals: number = Math.max(4, sacR - 1);
    const junction: number[] = [];
    for (let si: number = 0; si <= intervals; ++si) {
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const { row, at, seed } = vestibule[k]!;
        // Reserve the actual intersection for the connector. Its next
        // neighbour is one course farther into the lining on this ray.
        const rf: number = row * (intervals - si) / (intervals + 1);
        const site = at(rf);
        nextLoop[k] = builder.addVertex({ pos: site.point, owner: sacOwner, station: site.station, share: site.share });
        if (si === 0) {
          const rim = at(row);
          const v = builder.addVertex({ pos: rim.point, owner: sacOwner, station: rim.station, share: rim.share });
          junction.push(v);
          if (seed) builder.setTrimSeed(v, seed);
        }
        if (si === 1) {
          // Both patches terminate on the same trim vertex. Continue
          // through it with one tangent even where the slit is oblique.
          const v = junction[k]!;
          const p = builder.getPosition(v);
          const tangent = AutoMovieGeometrySolidVector.sub(builder.getPosition(prevLoop[k]!), builder.getPosition(slitEnd[k]!));
          fitHumanJoin(builder, builder.getPosition(approach[k]!), slitEnd[k]!, [], v,
            AutoMovieGeometrySolidVector.add(p, tangent), "vestibule.entry");
          fitHumanJoin(builder, AutoMovieGeometrySolidVector.sub(p, tangent), v, [], prevLoop[k]!,
            builder.getPosition(nextLoop[k]!), "vestibule");
        }
      }
      if (si === 0) {
        pairRingMirror(junction);
        builder.stitchLoops(prevLoop, junction);
        prevLoop = junction;
        builder.recordBoundary("vestibule", junction);
      }
      pairRingMirror(nextLoop);
      builder.stitchLoops(prevLoop, nextLoop);
      prevLoop = nextLoop;
    }
    const sacBackPos: AutoMovieVector3Tuple = sacSketch.start
      ? [sacSketch.start[0], sacSketch.start[1], sacSketch.start[2]]
      : sketchRingCenter(sacSketch, 0, false);
    const sacApex: number = builder.addVertex({
      pos: sacBackPos,
      owner: sacOwner,
      station: 0,
      share: 0,
    });
    builder.pairMirror(sacApex, sacApex);
    builder.capLoop(prevLoop, sacApex);
  }

  // 3. Stitch Left & Right Recessed Nostril Pockets (12-vertex holes).
  const symmetricNostrils: boolean = central && widths.nostrilCut === rightWidths.nostrilCut &&
    leftAnchors === rightAnchors && sketches["noseWing.right"] === undefined &&
    sketches["noseRim.right"] === undefined && sketches["nostril.right"] === undefined;
  for (const side of (symmetricNostrils ? ["left"] : ["left", "right"]) as readonly ("left" | "right")[]) {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    const isRight: boolean = side === "right";
    const nostrilSketch: IHumanSkinSketch =
      (isRight ? sketches["nostril.right"] : undefined) ?? sketches.nostril!;
    // Right `.right` sketches are authored in left space, so always reflect when `isRight`!
    const mirrorX: boolean = isRight;
    const nostrilOwner: number = partIndex.get(isRight ? "nostril.right" : "nostril")!;
    const leftLoop: number[] = holeLoops.get("nostril.left")!;
    const holeLoop: number[] = isRight ? builder.beginRightRegion(leftLoop) : leftLoop;
    const m: number = holeLoop.length;
    const nR: number = nostrilSketch.rows.length;
    const openingRow: number = 1;
    const rim = (isRight ? sketches["noseRim.right"] : undefined) ?? sketches.noseRim;
    const wingSketch = (isRight ? sketches["noseWing.right"] : undefined) ?? sketches.noseWing;
    let prevLoop: number[] = holeLoop;
    if (rim && wingSketch && sketches.columella && partIndex.has(isRight ? "noseRim.right" : "noseRim")) {
      const join = traceHumanAlarJoin(nostrilSketch, rim, wingSketch, sketches.columella, isRight, m,
        sketches.noseTip, (isRight ? rightWidths : widths).nostrilCut, sketches.nose);
      notes.push(...join.notes);
      const margin = join.margin.map(({ point, part, station, share }) => {
        const name = isRight && (part === "noseRim" || part === "noseWing") ? part + ".right" : part;
        return builder.addVertex({ pos: point, owner: partIndex.get(name)!, station, share });
      });
      builder.stitchLoops(holeLoop, margin);
      builder.recordBoundary(`alar${isRight ? ".right" : ""}`, margin);
      prevLoop = margin;
      const passage = placeHumanPassage(sections, nostrilSketch, isRight ? "nostril.right" : "nostril",
        isRight, join.lining);
      for (const [row, course] of join.lining.entries()) {
        const loop = course.map((_, k) => {
          const { point, station, share } = passage(row, k);
          return builder.addVertex({ pos: point, owner: nostrilOwner, station, share });
        });
        builder.stitchLoops(prevLoop, loop);
        if (row === 0) {
          builder.recordBoundary(isRight ? "nostril.right" : "nostril", loop);
          for (let k = 0; k < m; ++k) {
            const v = holeLoop[k]!;
            fitHumanJoin(builder, builder.outsidePoint(v) ?? builder.getPosition(v), v, [], margin[k]!,
              builder.getPosition(loop[k]!), isRight ? "alar.entry.right" : "alar.entry");
          }
        }
        if (course === join.lining[1]) registerHumanRim(builder, isRight ? "alar.right" : "alar",
          holeLoop, margin, prevLoop, loop);
        prevLoop = loop;
      }
    } else {
      // The boundary starts at the rear of the wing, runs forward
      // around the lobule and returns along the columella. Snap the
      // twelve equal-angle rays to the drawn drop. Every quarter turn
      // is a measured axis. Keep that correspondence through the bend.
      const columns: number = nostrilSketch.rows[openingRow]!.length;
      // The front of the drop turns with the declared nostril angle.
      // The skin around it stays in place. Rotate the correspondence
      // by whole intervals so the four measured axes stay on the rim.
      const front = nostrilSketch.rows[openingRow]![0]!;
      const rear = nostrilSketch.rows[openingRow]![Math.floor(columns / 2)]!;
      const azimuth = AutoMovieGeometryMath.atan2(rear[0] - front[0], front[2] - rear[2]);
      const phase = 4 + Math.round(m * azimuth / (2 * Math.PI));
      const rays = new Float64Array(m);
      for (let k = 0; k < m; ++k) {
        const ray = (phase + m - k) % m * columns / m;
        // A user-supplied passage may have fewer rays than the hole.
        // Rounding those bearings would collapse adjacent triangles.
        rays[k] = columns < m ? ray : Math.round(ray) % columns;
      }
      // Turn over the free margin before entering the measured drop.
      // The outer skin rises much faster than the lining at the ala.
      // Joining it straight to the aperture folds both sheets onto
      // one another. Carry less of the roll across the narrow sill.
      if (nR > openingRow + 1) {
        const margin: number[] = new Array<number>(m);
        const wing = partIndex.get(isRight ? "noseWing.right" : "noseWing")!;
        const column = partIndex.get("columella")!;
        for (let k = 0; k < m; ++k) {
          const ray = rays[k]!;
          sampleSketchInto(nostrilSketch, openingRow, ray, mirrorX, ptBuf, 0);
          sampleSketchInto(nostrilSketch, openingRow, ray + columns / 2, mirrorX, ptBuf, 3);
          const dx = ptBuf[0]! - ptBuf[3]!;
          const dy = ptBuf[1]! - ptBuf[4]!;
          const dz = ptBuf[2]! - ptBuf[5]!;
          const sill = k >= 9;
          const diameter = AutoMovieGeometryMath.hypot(dx, dy, dz);
          const radial = diameter > 0 ? Math.min(0.25, (sill ? 0.16 : 0.55) * (isRight ? rightWidths : widths).nostrilCut / diameter) : 0;
          sampleSketchInto(nostrilSketch, openingRow + 1, ray, mirrorX, ptBuf, 3);
          const turn = sill ? 0.05 : 0.14;
          margin[k] = builder.addVertexXYZ(
            ptBuf[0]! + radial * dx + turn * (ptBuf[0]! - ptBuf[3]!),
            ptBuf[1]! + radial * dy + turn * (ptBuf[1]! - ptBuf[4]!),
            ptBuf[2]! + radial * dz + turn * (ptBuf[2]! - ptBuf[5]!),
            k < 5 ? wing : column, 0, ray / columns,
          );
        }
        builder.stitchLoops(holeLoop, margin);
        builder.recordBoundary(`alar${isRight ? ".right" : ""}`, margin);
        prevLoop = margin;
      }
      for (let row = openingRow; row < nR; ++row) {
        const nextLoop: number[] = new Array<number>(m);
        for (let k = 0; k < m; ++k) {
          const ray = rays[k]!;
          sampleSketchInto(nostrilSketch, row, ray, mirrorX, ptBuf, 0);
          nextLoop[k] = builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, nostrilOwner, row, ray / columns);
        }
        builder.stitchLoops(prevLoop, nextLoop);
        if (row === openingRow) builder.recordBoundary(`nostril${isRight ? ".right" : ""}`, nextLoop);
        prevLoop = nextLoop;
      }
    }
    const endPos: AutoMovieVector3Tuple = nostrilSketch.end
      ? [mirrorX ? -nostrilSketch.end[0] : nostrilSketch.end[0], nostrilSketch.end[1], nostrilSketch.end[2]]
      : sketchRingCenter(nostrilSketch, nR - 1, mirrorX);
    const apex: number = builder.addVertex({
      pos: endPos,
      owner: nostrilOwner,
      station: nostrilSketch.places?.at(-1) ?? nR - 1,
      share: 0,
    });
    builder.capLoop(prevLoop, apex);

    if (symmetricNostrils) builder.mirrorRegion(vStart, tStart, mirrorOwner);
    else if (isRight) builder.endRightRegion();
  }

  // The hollow clears the skull behind each ear. The concha cuts the
  // pinna itself and the canal turns farther into the conchal floor.
  const skull = sections && intersectHumanSkinStrip(headSketch, "entry");
  const symmetricEars: boolean = rightAnchors === leftAnchors && ["ear", "earHollow", "concha", "conchaBack", "earCanal", "helix", "helixGroove"]
    .every((name) => sketches[name + ".right"] === undefined);
  for (const side of (symmetricEars ? ["left"] : ["left", "right"]) as readonly ("left" | "right")[]) {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    const isRight: boolean = side === "right";
    const earSketch: IHumanSkinSketch =
      (isRight ? sketches["ear.right"] : undefined) ?? sketches.ear!;
    const hollowSketch: IHumanSkinSketch =
      (isRight ? sketches["concha.right"] : undefined) ?? sketches.concha!;
    const mirrorEar: boolean = isRight;
    const mirrorHollow: boolean = isRight;
    const earOwner: number = partIndex.get(isRight ? "ear.right" : "ear")!;
    const hollowOwner: number = partIndex.get(isRight ? "concha.right" : "concha")!;

    const leftLoop: number[] = holeLoops.get("ear.left")!;
    const holeLoop: number[] = isRight ? builder.beginRightRegion(leftLoop) : leftLoop;
    const m: number = holeLoop.length; // 36
    const eR: number = earSketch.rows.length;
    const eC: number = earSketch.rows[0]!.length;
    // traceHumanEar rounds each corner with four samples. Start behind
    // the free edge so the two root blends leave its crest intact. Finish
    // at the foot of the concha wall, before the overlapping floor.
    const rootRow: number = Math.max(1, eR - 8);
    const conchaRow: number = Math.min(rootRow - 1, 8);

    const holePts: AutoMovieVector3Tuple[] = holeLoop.map((v) => builder.getPosition(v));
    const earCols: Float64Array = alignSketchColumnsToLoop(earSketch, rootRow, holePts, mirrorEar);

    // Retain each turn of the helix. The root blend occupies the
    // supporting width along the rear shell, before the first rim.
    const earSteps: number = Math.max(16, rootRow - conchaRow);
    const width: number = (isRight ? rightWidths : widths).ear;
    const helix = (isRight ? sketches["helix.right"] : undefined) ?? sketches.helix;
    const helixOwner = partIndex.get(isRight ? "helix.right" : "helix");
    const crest = helix && helixOwner !== undefined ? mapHumanHelix(earSketch, helix, earCols, isRight) : undefined;
    if (helix?.helixTurns && helixOwner !== undefined && !crest) notes.push({
      node: "skin", contract: "the helix has a connected exposed crest",
      detail: `No continuous crest on the ${side} ear.`,
    });
    const groove = (isRight ? sketches["helixGroove.right"] : undefined) ?? sketches.helixGroove;
    const grooveOwner = partIndex.get(isRight ? "helixGroove.right" : "helixGroove");
    const floor = groove && grooveOwner !== undefined
      ? mapHumanHelix(earSketch, groove, earCols, isRight, traceHumanHelixGroove) : undefined;
    if (groove?.helixTurns && grooveOwner !== undefined && !floor) notes.push({
      node: "skin", contract: "the scapha follows the free margin of the helix",
      detail: `No continuous exposed groove on the ${side} ear.`,
    });
    // The projecting rim and the recessed groove cross the plate
    // midway between their respective support sections. Transport
    // both ordered arcs, including the uncut portion of each loop.
    const stepAt = (row: number): number =>
      Math.round(earSteps * (rootRow - row) / (rootRow - conchaRow));
    const crestStep: number = stepAt(21.5);
    const floorStep: number = stepAt(13.5);
    const shift: number = crest && floor
      ? eC * Math.round((crest.travel[0]! - floor.travel[0]!) / eC) : 0;
    const rootRings: number[][] = [];
    let prevLoop: number[] = holeLoop;
    let bowlApproach: number[] = holeLoop;
    for (let s: number = 0; s <= earSteps; ++s) {
      const outer: boolean = s <= crestStep;
      const middle: boolean = !outer && s <= floorStep;
      const t: number = outer ? s / crestStep : middle
        ? (s - crestStep) / (floorStep - crestStep)
        : (s - floorStep) / (earSteps - floorStep);
      const rf: number = outer ? rootRow + t * (21.5 - rootRow) : middle
        ? 21.5 + t * (13.5 - 21.5) : 13.5 + t * (conchaRow - 13.5);
      const nextLoop: number[] = new Array<number>(m);
      for (let k: number = 0; k < m; ++k) {
        const site = s === crestStep ? crest?.sites[k] : s === floorStep ? floor?.sites[k] : undefined;
        const owner = s === crestStep ? helixOwner : grooveOwner;
        if (site && owner !== undefined) {
          nextLoop[k] = builder.addVertex({ pos: site.point, owner, station: site.station, share: site.share });
        } else {
          const rimTurn: number = crest?.travel[k] ?? 0;
          const floorTurn: number = (floor?.travel[k] ?? 0) + shift;
          const travel: number = outer ? t * rimTurn : middle
            ? (1 - t) * rimTurn + t * floorTurn : (1 - t) * (floorTurn - shift);
          const col: number = ((earCols[k]! + travel) % eC + eC) % eC;
          sampleSketchInto(earSketch, rf, col, mirrorEar, ptBuf, 0);
          const station = earSketch.places ? sampleSketchStation(earSketch.places, rf) : rf;
          nextLoop[k] = builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, earOwner, station, col / eC);
        }
        if (s <= 1) seamVertices.add(nextLoop[k]!);
      }
      if (s < 4) rootRings.push(nextLoop);
      if (s === earSteps) bowlApproach = prevLoop;
      if (s === crestStep && crest)
        builder.recordPath(isRight ? "helix.right" : "helix", nextLoop.slice(crest.start, crest.end + 1));
      if (s === floorStep && floor)
        builder.recordPath(isRight ? "helixGroove.right" : "helixGroove", nextLoop.slice(floor.start, floor.end + 1));
      builder.stitchLoops(prevLoop, nextLoop);
      prevLoop = nextLoop;
    }

    for (let k: number = 0; k < m; ++k) {
      const rim: number = holeLoop[k]!;
      const hp = holePts[k]!;
      const entry = builder.getPosition(rootRings[0]![k]!);
      const gap: number = AutoMovieGeometrySolidVector.distance(hp, entry);
      const trim: number = gap > 0 ? gap / (gap + width) : 0;
      const q = sections && skull && rootRow > 21.5
        ? placeHumanPinnaRim(sections, skull, earSketch, earCols[k]!, 21.5, isRight, hp, width)
        : AutoMovieGeometrySolidVector.add(hp, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(entry, hp), trim));
      builder.setPosition(rim, q);
      if (symmetricEars) builder.setPositionXYZ(builder.getMirror(rim), -q[0], q[1], q[2]);
      fitHumanJoin(builder, builder.outsidePoint(rim) ?? hp, rim,
        [rootRings[0]![k]!, rootRings[1]![k]!], rootRings[2]![k]!,
        builder.getPosition(rootRings[3]![k]!), `ear${isRight ? ".right" : ""}`);
    }

    // The cutter follows the inclined ear plate. Rows above the seventh
    // section are the exterior continuation of the cutter in air.
    const ehR: number = hollowSketch.rows.length;
    const ehC: number = hollowSketch.rows[0]!.length;
    const ehEntryRow: number = Math.min(ehR - 1, 7);
    // The two outlines were drawn on the same tilted rays. Independent
    // nearest-column fits rotate the cutter underneath the helix.
    const hollowCols: Float64Array = ehC === eC ? earCols : alignSketchColumnsToLoop(
      hollowSketch, ehEntryRow, prevLoop.map((v) => builder.getPosition(v)), mirrorHollow,
    );
    const canalOwner = partIndex.get(isRight ? "earCanal.right" : "earCanal");
    const canal = (isRight ? sketches["earCanal.right"] : undefined) ?? sketches.earCanal;
    if (canal && canalOwner !== undefined) {
      const join = traceHumanConchaJoin(hollowSketch, canal, hollowCols, isRight);
      notes.push(...join.notes);
      const bore = placeHumanPassage(sections, canal, isRight ? "earCanal.right" : "earCanal",
        isRight, join.bore);
      const bowlRim = prevLoop;
      builder.recordBoundary(isRight ? "concha.rim.right" : "concha.rim", bowlRim);
      let previousFloor: number[] = prevLoop;
      let floorEnd: number[] = prevLoop;
      for (const [name, courses, owner] of [
        ["concha", join.floor, hollowOwner], ["earCanal", join.bore, canalOwner],
      ] as const) {
        for (const [row, course] of courses.entries()) {
          // Keep the shared concha crossing. Only the deeper courses
          // lie entirely inside the canal.
          const loop = course.map((site, k) => {
            const { point, station, share } = name === "earCanal" && row > 0 ? bore(row, k) : site;
            return builder.addVertex({ pos: point, owner, station, share });
          });
          if (course === join.floor[1]) {
            registerHumanRim(builder, isRight ? "concha.join.right" : "concha.join",
              bowlApproach, bowlRim, prevLoop, loop);
          } else if (course === join.floor.at(-1)) {
            previousFloor = prevLoop;
            floorEnd = loop;
          } else if (course === join.bore[1]) {
            registerHumanRim(builder, isRight ? "meatus.right" : "meatus", previousFloor, floorEnd, prevLoop, loop);
          }
          builder.stitchLoops(prevLoop, loop);
          if (course === courses[0]) builder.recordBoundary(isRight ? name + ".right" : name, loop);
          prevLoop = loop;
        }
      }
      builder.capLoop(prevLoop, builder.addVertex({
        pos: join.apex, owner: canalOwner, station: canal.places?.[0] ?? 0, share: 0,
      }));
    } else {
      for (let rf = ehEntryRow; rf >= 0; --rf) {
        const nextLoop: number[] = new Array<number>(m);
        for (let k: number = 0; k < m; ++k) {
          sampleSketchInto(hollowSketch, rf, hollowCols[k]!, mirrorHollow, ptBuf, 0);
          nextLoop[k] = builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, hollowOwner, rf, hollowCols[k]! / ehC);
        }
        builder.stitchLoops(prevLoop, nextLoop);
        if (rf === ehEntryRow) builder.recordBoundary(`concha${isRight ? ".right" : ""}`, nextLoop);
        prevLoop = nextLoop;
      }
      const start = hollowSketch.start;
      const pos: AutoMovieVector3Tuple = start
        ? [isRight ? -start[0] : start[0], start[1], start[2]]
        : sketchRingCenter(hollowSketch, 0, mirrorHollow);
      builder.capLoop(prevLoop, builder.addVertex({ pos, owner: hollowOwner, station: 0, share: 0 }));
    }

    if (symmetricEars) builder.mirrorRegion(vStart, tStart, mirrorOwner);
    else if (isRight) builder.endRightRegion();
  }

  return bottomLoop;
}
