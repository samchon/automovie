import {
  AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, type AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import { composeHumanSkin, isSelfSymmetricSketch } from "../composeHumanSkin";
import { HUMAN_FINGER_FORMS } from "../limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "../limb/HUMAN_TOE_FORMS";
import { humanReliefPlaces } from "../limb/humanReliefPlaces";
import { prepareHumanJoinWidths } from "../prepareHumanJoinWidths";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { HEAD_COLS, buildHeadManifold } from "./buildHeadManifold";
import {
  buildArmWithHand,
  buildLegWithFoot,
  reverseLoop,
} from "./buildLimbManifolds";
import { findRowByPlace } from "./findRowByPlace";
import { certifyHumanContour } from "./certifyHumanContour";
import { fitHumanJoin } from "./fitHumanJoin";
import { independentHumanSides } from "./independentHumanSides";
import { mapHumanShoulder } from "./mapHumanShoulder";
import { mapHumanTrunkBearings } from "./mapHumanTrunkBearings";
import { mixPoint } from "./mixPoint";
import { placeHumanTrunkRows } from "./placeHumanTrunkRows";
import { projectHumanSection } from "./projectHumanSection";
import { resolveHumanJoinWidths } from "./resolveHumanJoinWidths";
import { resolveHumanSectionWall } from "./resolveHumanSectionWall";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { sketchRingCenter } from "./sketchRingCenter";
import { traceHumanExposure } from "./traceHumanExposure";

const TRUNK_COLS: number = HEAD_COLS; // 64
const TRUNK_ROWS: number = 56;
const AXILLA: number = 34;
const ACROMION: number = AXILLA + 8;

const SINGLE_PARTS = [
  "trunk",
  "head",
  "nose",
  "columella",
  "lips",
  "lipSlit",
  "mouth.sac",
  "noseTip",
  "spinalGroove",
  "umbilicus",
] as const;

function digitParts(forms: Readonly<Record<string, unknown>>): string[] {
  const digits: string[] = Object.keys(forms);
  return [...digits, ...digits.map((name) => `${name}Nail`),
    ...digits.flatMap((name) => [`${name}Extensor`, `${name}Crease`])];
}

const ARM_PARTS: readonly string[] = [
  "arm", "olecranon", "thenarPad", "cubitalCrease", ...digitParts(HUMAN_FINGER_FORMS),
];
const LEG_PARTS: readonly string[] = [
  "leg", "patella", "infrapatellarHollow", "foot", "navicular", "archRecess",
  ...digitParts(HUMAN_TOE_FORMS),
];

const PAIRED_PARTS = [
  "noseWing",
  "lids",
  "globe",
  "nostril",
  "ear",
  "earHollow",
  "concha",
  "earCanal",
  "conchaBack",
  "helix",
  "helixGroove",
  "noseRim",
  "scapula",
  "costalMargin",
  ...ARM_PARTS,
  ...LEG_PARTS,
] as const;

const REQUIRED_BASE_PARTS: readonly string[] = [...SINGLE_PARTS, ...PAIRED_PARTS];

/** Check whether `sketches` contains every required anatomical part of the full human skin. */
export function hasCompleteHumanSketches(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
): boolean {
  for (let i: number = 0; i < REQUIRED_BASE_PARTS.length; ++i) {
    if (sketches[REQUIRED_BASE_PARTS[i]!] === undefined) return false;
  }
  return true;
}

/** Join the exposed anatomical charts on a common physical vertex table. */
export function buildSharedHumanSurface(
  source: Readonly<Record<string, IHumanSkinSketch>>,
  deferNormals: boolean,
  quads?: Map<number, readonly [number, number, number, number]>,
  meridians?: Map<string, AutoMovieVector3Tuple[][]>,
  accuracyMetres?: number,
  phase?: (name: string) => void,
  onClearance?: (inspect: ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>) => void,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanSurface | Omit<IHumanSurface, "normals"> {
  phase?.("human.composeSkin");
  if (!hasCompleteHumanSketches(source)) {
    const missing: string[] = REQUIRED_BASE_PARTS.filter((name) => source[name] === undefined);
    throw new RangeError(`Missing parts of the skin: ${missing.join(", ")}.`);
  }
  const sketches = independentHumanSides(source, PAIRED_PARTS);
  // Evaluate the same complete composition as the general contourer.
  // Its ordered cuts act on the merged tissue in the drawing frame.
  // The anatomical net below specifies correspondence and search fibres.
  const measure = prepareHumanJoinWidths(sketches);
  const { tree, mirror, used, notes: findings } = composeHumanSkin(HUMAN_SKIN_ASSEMBLY, sketches, measure);
  notes.push(...findings);
  for (const node of Object.keys(sketches))
    if (!used.has(node)) notes.push({
      node,
      contract: "every part in the skin",
      detail: "The part was sketched, and the assembly of the skin does not name it.",
    });

  phase?.("human.prepareField");
  const field = AutoMovieGeometryLoftAssembly.prepareProjection(tree, mirror, "columns");
  phase?.("human.buildCharts");
  const parts: string[] = [];
  const partIndex: Map<string, number> = new Map();
  const mirrorOwnerTable: number[] = [];

  for (const name of SINGLE_PARTS) {
    const id: number = parts.length;
    partIndex.set(name, id);
    parts.push(name);
    mirrorOwnerTable.push(id);
  }
  for (const name of PAIRED_PARTS) {
    const leftId: number = parts.length;
    partIndex.set(name, leftId);
    parts.push(name);
    const rightName: string = `${name}.right`;
    const rightId: number = parts.length;
    partIndex.set(rightName, rightId);
    parts.push(rightName);
    mirrorOwnerTable.push(rightId, leftId);
  }
  const mirrorOwner = (owner: number): number => mirrorOwnerTable[owner] ?? owner;

  // Reserve the complete body once. Each digit has one plate section
  // for every bed drawing and one return for every front drawing.
  let capacity: number = 2 * HEAD_COLS * 64 + 2 * TRUNK_COLS * TRUNK_ROWS
    + 2 * (2 * 40 * (50 + 66) + 28 * 48);
  for (const name of [...Object.keys(HUMAN_FINGER_FORMS), ...Object.keys(HUMAN_TOE_FORMS)]) {
    for (const suffix of ["", ".right"]) {
      const plate = sketches[`${name}Nail${suffix}`] ?? sketches[`${name}Nail`]!;
      const digit = sketches[name + suffix] ?? sketches[name]!;
      capacity += 16 * 10 + 1 + (plate.nail ? (plate.rows.length + 1) *
        (plate.nail.turns[0]!.length - 3 + digit.rows[0]!.length / 2) : 0);
    }
  }
  const sections: IHumanJoinSections = {
    field, notes, accuracyMm: 1000 * (accuracyMetres ?? HUMAN_SKIN_ACCURACY),
  };
  const builder = new HumanQuadManifoldBuilder(quads, meridians, capacity,
    (point) => field(point).distance - sections.accuracyMm);
  const seamVertices: Set<number> = new Set();
  const widths = resolveHumanJoinWidths(sketches, "left", measure);
  const rightWidths = Object.keys(sketches).some((name) => name.endsWith(".right"))
    ? resolveHumanJoinWidths(sketches, "right", measure) : widths;
  const central: boolean = mirror !== undefined || SINGLE_PARTS.every((name) => isSelfSymmetricSketch(sketches[name]!));
  const neckCollar: number[] = [];
  // 1. Build the head complex (head + ears/earHollow + 48-station lids/globes + lips/slit/mouth.sac + 3D nose/nostrils).
  const headNeckLoop: number[] = buildHeadManifold(
    builder,
    sketches,
    partIndex,
    mirrorOwner,
    seamVertices,
    widths,
    neckCollar,
    rightWidths,
    central,
    notes,
    sections,
  );

  const trunkSketch: IHumanSkinSketch = sketches.trunk!;
  const trunkPlaces: readonly number[] = resolveSketchPlaces(trunkSketch);
  const trunkR: number = trunkSketch.rows.length;
  const trunkC: number = trunkSketch.rows[0]!.length;
  const trunkOwner: number = partIndex.get("trunk")!;
  const bearings: Float64Array = mapHumanTrunkBearings(trunkSketch, TRUNK_COLS);
  const angles = trunkSketch.bearings;
  if (angles && 2 * (angles.length - 1) === trunkC) {
    // A fibre arriving from a neighbouring chart reports a fractional
    // source column. The torso itself is addressed by physical azimuth.
    builder.setColumnPhases(trunkOwner, Float64Array.from({ length: trunkC }, (_, k) => {
      const phase = (angles[Math.min(k, trunkC - k)]! + 90) / 360;
      return k <= trunkC / 2 ? phase : 1 - phase;
    }));
  }
  const raw: readonly number[] = trunkSketch.places ?? trunkPlaces;
  const profile = trunkSketch.profile;
  const rTrunkStart: number = findRowByPlace(raw, profile?.reach.root ?? 0.196);
  const last: number = findRowByPlace(raw, profile?.reach.to ?? raw.at(-1)!);
  // Keep the oblique neck tape intact. Depart for the jaw independently
  // along each meridian, before either buried cap can enter the strip.
  const neck: Float64Array = new Float64Array(TRUNK_COLS);
  let rTrunkNeck: number = last;
  const ptBuf: Float64Array = new Float64Array(3);
  for (let c: number = 0; c < TRUNK_COLS; ++c) {
    const jaw = builder.getPosition(headNeckLoop[c]!);
    const place = profile?.placeOf?.(jaw);
    const frame = place == null ? undefined : profile?.frame?.(place);
    // Intersect the descending neck generator with the transported
    // departure plane. A nearest-row cut jumps across oblique sections.
    let r: number = place == null ? last : Math.min(last, findRowByPlace(raw, place));
    let upper: number = r;
    let above: number = 0;
    for (; r > rTrunkStart; r = Math.ceil(r) - 1) {
      if (profile) ptBuf.set(profile.at(sampleSketchStation(raw, r), c * 360 / TRUNK_COLS - 90));
      else sampleSketchInto(trunkSketch, r, bearings[c]!, false, ptBuf, 0);
      const height: number = frame
        ? (ptBuf[0]! - jaw[0]) * frame.along[0] + (ptBuf[1]! - jaw[1]) * frame.along[1]
          + (ptBuf[2]! - jaw[2]) * frame.along[2]
        : ptBuf[1]! - jaw[1];
      if (height <= 0) {
        if (above > 0) r += (upper - r) * -height / (above - height);
        break;
      }
      above = height;
      upper = r;
    }
    neck[c] = r;
    rTrunkNeck = Math.min(rTrunkNeck, r);
  }

  // The neck can leave the jaw at a different height on every ray.
  // Distribute the excess over the material interval above the last
  // intact tape. A fixed number of sample rows would change the slope
  // whenever the drawing inserted a section near the throat.
  const nominal: number = sampleSketchStation(raw, rTrunkNeck);
  let collar: number = trunkSketch.suprasternale !== undefined && trunkSketch.suprasternale < nominal
    ? trunkSketch.suprasternale : sampleSketchStation(raw, Math.max(rTrunkStart, rTrunkNeck - 1));
  const carried: readonly number[] = profile?.tapes ?? [];
  if (carried.length) {
    const lastTape: number | undefined = carried.findLast((tape) => tape < nominal);
    if (lastTape !== undefined) collar = lastTape;
  }
  // A high occiput and a low throat do not cover the same part of
  // the neck. Retain the oblique guide under a detached chin, where
  // there is air between the two surfaces on this section.
  const exposedNeck = traceHumanExposure(sections, trunkSketch, "trunk", ["head"], false, "collar");
  const guard: number = findRowByPlace(raw, collar);
  for (let c = 0; c < TRUNK_COLS; ++c) {
    if (mirror && c > TRUNK_COLS / 2) neck[c] = neck[TRUNK_COLS - c]!;
    else neck[c] = exposedNeck(bearings[c]!, neck[c]!, guard) ?? neck[c]!;
    rTrunkNeck = Math.min(rTrunkNeck, neck[c]!);
  }
  const departure: number = sampleSketchStation(raw, rTrunkNeck);
  const neckPlaces: Float64Array = Float64Array.from(neck, (row) => sampleSketchStation(raw, row));

  const crotchFloor: AutoMovieVector3Tuple = trunkSketch.start
    ? [0, trunkSketch.start[1], trunkSketch.start[2]]
    : sketchRingCenter(trunkSketch, 0, false);

  // Read the two armholes independently. Outside either support the
  // torso keeps its measured stations, even on an asymmetric edit.
  const flank = (rightSide: boolean) => {
    // The middle of the oval stays on the same material generator
    // through the lower and upper turns. Invert that generator only.
    const column = bearings[rightSide ? TRUNK_COLS - 15 : 15]!;
    const height = (row: number): number => {
      sampleSketchInto(trunkSketch, row, column, false, ptBuf, 0);
      return ptBuf[1]!;
    };
    return (targetY: number, low: number, high: number): number => {
      let upper: number = Math.min(trunkR - 1, high);
      let top: number = height(upper);
      if (targetY >= top) return upper;
      // Descend from the neck so a folded lower profile cannot steal
      // the material address of the chest on this side.
      while (upper > low) {
        const lower: number = Math.max(low, Math.ceil(upper) - 1);
        const bottom: number = height(lower);
        if (bottom <= targetY)
          return lower + (upper - lower) * ((targetY - bottom) / (top - bottom));
        top = bottom;
        upper = lower;
      }
      return low;
    };
  };
  const shoulder = (armSketchRef: IHumanSkinSketch, width: number, rightSide: boolean) => {
    const axis: AutoMovieVector3Tuple = [rightSide ? -1 : 1, 0, 0];
    const arm: string = rightSide ? "arm.right" : "arm";
    // The exit of the flank and the next entry into this upper arm
    // enclose the free part of the axilla. Compare them on one line
    // through the inner generator. Extrema at unrelated heights or
    // depths cannot decide whether this particular section is clear.
    const exposed = (point: AutoMovieVector3Tuple): boolean => {
      const [x, y, z] = point;
      const origin: AutoMovieVector3Tuple = [0, y, z];
      const projection = projectHumanSection(field.project, origin, axis, x + width, sections.accuracyMm);
      const { boundaries } = projection;
      const entry: number = boundaries.findIndex((wall) => !wall.exit && !wall.cut && wall.t > 0 && wall.part === arm);
      if (entry < 0) return false;
      const previous = boundaries[entry - 1];
      const near = resolveHumanSectionWall(sections, projection, entry, origin, axis, width);
      if (!near || near.part !== arm) return false;
      const outer = Math.min(x, near.t);
      let inner = 0;
      if (previous && previous.t > 0) {
        if (!previous.exit || previous.cut) return false;
        const flank = resolveHumanSectionWall(sections, projection, entry - 1, origin, axis, width);
        if (!flank || flank.part === arm) return false;
        inner = Math.max(0, flank.t);
      }
      if (outer <= inner) return false;
      const probe: number = outer - (width > 0 ? Math.min(width, outer - inner) : outer - inner) / 2;
      return field([axis[0] * probe, y, z]).distance > sections.accuracyMm;
    };
    const armPlacesRef: readonly number[] = resolveSketchPlaces(armSketchRef);
    const [acromion, crest] = armSketchRef.deltoid ?? [1.004, 1.092];
    const rArmRef = findRowByPlace(armPlacesRef, acromion);
    let armMinY = Infinity;
    let armMaxY = -Infinity;
    for (let c = 0; c < armSketchRef.rows[0]!.length; ++c) {
      sampleSketchInto(armSketchRef, rArmRef, c, false, ptBuf, 0);
      armMinY = Math.min(armMinY, ptBuf[1]!);
      armMaxY = Math.max(armMaxY, ptBuf[1]!);
    }
    const axilla: number = armSketchRef.profile?.tapes?.find((p) => p > crest && p < 1.5) ?? 1.18;
    const elbow: number = armSketchRef.profile?.tapes?.find((p) => Math.abs(p - 1.998) < 0.04) ?? 1.998;
    let axillaPlace: number = axilla;
    let clear: boolean = false;
    const support = (row: number) => {
      const i: number = Math.floor(row);
      const t: number = row - i;
      const ring = armSketchRef.rows[i]!;
      const next = armSketchRef.rows[i + 1];
      let low: number = Infinity;
      let inner: AutoMovieVector3Tuple | undefined;
      for (let k: number = 0; k < ring.length; ++k) {
        const p = !next || !t ? ring[k]! : mixPoint(ring[k]!, next[k]!, t);
        if (p[1] < low) low = p[1];
        if (!inner || p[0] < inner[0]) inner = p;
      }
      return { low, inner: inner! };
    };
    // Locate the last hidden and first clear supports on a single
    // ruling. The fitted crossing must not depend on refinement rows.
    const stop = findRowByPlace(armPlacesRef, elbow);
    let low: number = findRowByPlace(armPlacesRef, axilla);
    const first: number = low;
    let before = support(low);
    while (low < stop) {
      if (low === first && exposed(before.inner)) {
        axillaPlace = sampleSketchStation(armPlacesRef, low);
        armMinY = Math.min(armMinY, before.low);
        clear = true;
        break;
      }
      armMinY = Math.min(armMinY, before.low);
      let high = Math.min(stop, Math.floor(low) + 1);
      let after = support(high);
      if (exposed(after.inner)) {
        while (V.distance(before.inner, after.inner) > sections.accuracyMm) {
          const middle = (low + high) / 2;
          if (middle === low || middle === high) break;
          const candidate = support(middle);
          if (exposed(candidate.inner)) {
            high = middle;
            after = candidate;
          } else {
            low = middle;
            before = candidate;
          }
        }
        if (high < stop) {
          axillaPlace = sampleSketchStation(armPlacesRef, high);
          armMinY = Math.min(armMinY, after.low);
          clear = true;
        }
        break;
      }
      low = high;
      before = after;
    }
    if (!clear) notes.push({
      node: arm, contract: "the inner arm clears the flank before the elbow",
      detail: `No open axillary section from station ${axilla} to the elbow at ${sections.accuracyMm} mm. Kept the axillary tape.`,
    });
    const findTrunkRowAtY = flank(rightSide);
    const rTrunkAxilla: number = findTrunkRowAtY(
      armMinY - width,
      rTrunkStart + 4,
      rTrunkNeck - 6,
    );
    const rTrunkAcromion: number = findTrunkRowAtY(
      armMaxY + width,
      rTrunkAxilla + 2,
      rTrunkNeck - 2,
    );
    return { low: rTrunkAxilla, high: rTrunkAcromion, axillaPlace };
  };
  const left = shoulder(sketches.arm!, widths.shoulder, false);
  const right = central && !sketches["arm.right"] && !sketches["scapula.right"] && !sketches["costalMargin.right"]
    ? left : shoulder(sketches["arm.right"] ?? sketches.arm!, rightWidths.shoulder, true);
  // A change of one shoulder must not move the other side or the two
  // median rails. The costal and scapular anchors bound the socket.
  const lastCourse: number = TRUNK_ROWS - 1;
  const half: number = TRUNK_COLS / 2;
  const tapes: readonly number[] = profile?.tapes ?? [];
  const navel: IHumanSkinSketch = sketches.umbilicus!;
  const mound = profile?.mound;
  const reliefSections = (...features: (IHumanSkinSketch | undefined)[]) =>
    humanReliefPlaces(...features.filter((feature): feature is IHumanSkinSketch => feature !== undefined));
  const median = (sketch: IHumanSkinSketch, neighbour: string): Float64Array => {
    return placeHumanTrunkRows(raw, [[0, rTrunkStart], [lastCourse, rTrunkNeck]], [
      sketch.relief?.place, sketches[neighbour]?.relief?.place, sketches[neighbour + ".right"]?.relief?.place,
      ...(sketch === navel && mound && mound.height > 0 ? [mound.place, mound.place - mound.fold] : []),
      ...tapes,
      ...reliefSections(sketch, sketches[neighbour], sketches[neighbour + ".right"]),
    ], notes);
  };
  const posterior: Float64Array = median(sketches.spinalGroove!, "scapula");
  const anterior: Float64Array = median(navel, "costalMargin");
  const frontStations: number[] = Array.from(anterior);
  const backStations: number[] = Array.from(posterior);
  const frontCourse = (place: number): number => findRowByPlace(frontStations, findRowByPlace(raw, place));
  // Through the fold, follow the measured material meridian even where
  // the same horizontal plane crosses the profile more than once.
  const bust = mound && mound.height > 0 ? {
    column: (mound.direction + 90) * TRUNK_COLS / 360,
    bottom: frontCourse(mound.place - mound.fold),
    apex: frontCourse(mound.place),
    top: frontCourse(mound.place + mound.upper),
  } : undefined;
  const rail = (socket: typeof left, suffix: string) => {
    const scapula = sketches["scapula" + suffix] ?? sketches.scapula;
    const costal = sketches["costalMargin" + suffix] ?? sketches.costalMargin;
    const blade = scapula?.relief;
    const rib = costal?.relief;
    const rows: Float64Array = placeHumanTrunkRows(raw, [
      [0, rTrunkStart], [AXILLA, socket.low], [ACROMION, socket.high], [lastCourse, rTrunkNeck],
    ], [blade?.place, rib?.place, ...tapes, ...reliefSections(scapula, costal)], notes);
    const bladeRow: number = blade ? findRowByPlace(backStations, findRowByPlace(raw, blade.place)) : AXILLA;
    const ribRow: number = rib ? frontCourse(rib.place) : AXILLA;
    const column = (relief: IHumanSkinSketch["relief"], edge: number): number => relief
      ? ((relief.bearing + 90) % 360) * TRUNK_COLS / 360 : edge;
    const back: number = column(blade, 9);
    const front: number = column(rib, 21);
    const rearKnot: number = Math.round(back);
    const frontKnot: number = Math.round(front);
    return {
      rows, back, front, bladeRow, ribRow,
      rearKnot: rearKnot > 0 && rearKnot < 9 ? rearKnot : 9,
      frontKnot: frontKnot > 21 && frontKnot < half ? frontKnot : 21,
    };
  };
  const leftRail = rail(left, "");
  const rightRail = left === right ? leftRail : rail(right, ".right");
  const opposite: Int32Array | undefined = central && leftRail === rightRail
    ? new Int32Array(TRUNK_COLS + 1) : undefined;
  const { grid: trunkGrid, bottomLoop: trunkPelvisLoop, topLoop: trunkNeckLoop, holeLoops: trunkHoles } =
    builder.buildCylinderGrid(
      TRUNK_ROWS,
      TRUNK_COLS,
      [
        // 8-row x 12-col dynamically anchored shoulder holes (perimeter = 40 === ARM_COLS),
        // centered 1 col posteriorly (c0=9..21 / 43..55) so anterior rim stays cleanly off the lateral breast!
        { id: "shoulder.left", r0: AXILLA, r1: ACROMION, c0: 9, c1: 21 },
        { id: "shoulder.right", r0: AXILLA, r1: ACROMION, c0: 43, c1: 55 },
      ],
      (r, c): number => {
        const side: number = Math.min(c, TRUNK_COLS - c);
        if (opposite && side !== c) return builder.reflectTrunk(opposite[side * 2]!);
        const support = side === c ? leftRail : rightRail;
        const { material, lateral } = mapHumanShoulder(
          r, side, AXILLA, lastCourse, support.back, support.bladeRow, support.front, support.ribRow,
        );
        const centre: Float64Array = side < 9 ? posterior : anterior;
        const weight: number = side < 9 ? Math.max(0, (side - support.rearKnot) / (9 - support.rearKnot))
          : side > 21 ? Math.max(0, (support.frontKnot - side) / (support.frontKnot - 21)) : 1;
        const at = (k: number): number => weight === 1 ? support.rows[k]!
          : centre[k]! + weight * (support.rows[k]! - centre[k]!);
        const a: number = Math.floor(material);
        const b: number = Math.ceil(material);
        const row: number = at(a) + (at(b) - at(a)) * (material - a);
        let column: number = lateral;
        if (bust && side > 21 && side < half && r > support.ribRow && r < bust.top) {
          // The front has two meridians per base column. Interpolate
          // complete ordered maps so the neighbouring rays cannot cross.
          const knot: number = Math.round(2 * bust.column) / 2;
          if (knot > 21 && knot < half) {
            const influence: number = Math.min((side - 21) / (knot - 21), (half - side) / (half - knot));
            const target: number = side + influence * (bust.column - knot);
            const amount: number = Math.min(1, (r - support.ribRow) / Math.max(1, bust.bottom - support.ribRow),
              (bust.top - r) / Math.max(1, bust.top - bust.apex));
            column += amount * (target - column);
          }
        }
        const meridian: number = side === c ? column : TRUNK_COLS - column;
        const c0: number = Math.floor(meridian);
        const c1: number = (c0 + 1) % TRUNK_COLS;
        const top: number = neckPlaces[c0]! + (meridian - c0) * (neckPlaces[c1]! - neckPlaces[c0]!);
        const place: number = sampleSketchStation(raw, row);
        const rf: number = place <= collar || departure === collar ? row
          : findRowByPlace(raw, place + (top - departure) * ((place - collar) / (departure - collar)));
        const share: number = meridian / TRUNK_COLS;
        if (profile) {
          const point: AutoMovieVector3Tuple = profile.at(sampleSketchStation(raw, rf), share * 360 - 90);
          ptBuf.set(point);
          if (side === 0 || side === TRUNK_COLS / 2) ptBuf[0] = 0;
        } else {
          const halfTurn = Math.min(share, 1 - share);
          const u = angles ? findRowByPlace(angles, halfTurn * 360 - 90) : halfTurn * trunkC;
          sampleSketchInto(trunkSketch, rf, share <= 0.5 ? u : trunkC - u, false, ptBuf, 0);
        }
        const v: number = builder.addVertexXYZ(ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, trunkOwner,
          sampleSketchStation(trunkPlaces, rf), share);
        if (opposite) opposite[side * 2] = v;
        return v;
      },
      true,
      (r) => r <= ACROMION,
    );
  for (let r: number = 0; r < TRUNK_ROWS; ++r) {
    for (let c: number = 0; c <= TRUNK_COLS / 2; ++c) {
      const mc: number = (TRUNK_COLS - c) % TRUNK_COLS;
      const a: number = trunkGrid[r * TRUNK_COLS + c]!;
      const b: number = trunkGrid[r * TRUNK_COLS + mc]!;
      if (a >= 0 && b >= 0) {
        builder.pairMirror(a, b);
      }
    }
  }

  builder.recordBoundary("shoulder", trunkHoles.get("shoulder.left")!);
  builder.recordBoundary("shoulder.right", trunkHoles.get("shoulder.left")!.map((v) => builder.getMirror(v)));
  const weldedHeadNeck: number[] = reverseLoop(headNeckLoop);
  builder.stitchLoops(trunkNeckLoop, weldedHeadNeck);
  builder.recordBoundary("neck", headNeckLoop);
  for (let c: number = 0; c < TRUNK_COLS; ++c) {
    const at = (back: number): number => trunkGrid[(TRUNK_ROWS - 1 - back) * TRUNK_COLS + c]!;
    fitHumanJoin(builder, builder.getPosition(at(2)), at(1),
      [at(0), headNeckLoop[c]!], neckCollar[HEAD_COLS + c]!,
      builder.getPosition(neckCollar[2 * HEAD_COLS + c]!), "neck");
  }
  // 3. Stitch Left & Right Arms + Hands + 5 Fingers + 5 Nails into shoulder holes.
  const symmetricArms: boolean = central && leftRail === rightRail &&
    ARM_PARTS.every((name) => sketches[`${name}.right`] === undefined);
  {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    buildArmWithHand(
      builder,
      "left",
      trunkHoles.get("shoulder.left")!,
      sketches,
      partIndex,
      seamVertices,
      widths,
      left.axillaPlace,
      sections,
    );
    if (symmetricArms) {
      for (const v of trunkHoles.get("shoulder.left")!)
        builder.setPositionXYZ(builder.getMirror(v), -builder.getX(v), builder.getY(v), builder.getZ(v));
      builder.mirrorRegion(vStart, tStart, mirrorOwner);
    } else {
      buildArmWithHand(
        builder,
        "right",
        builder.beginRightRegion(trunkHoles.get("shoulder.left")!),
        sketches,
        partIndex,
        seamVertices,
        rightWidths,
        right.axillaPlace,
        sections,
      );
      builder.endRightRegion();
    }
  }
  // The two hips share one median return, with one pole and independent
  // anterior and posterior arcs. Carry the material station through the
  // arc inversion. The buried side wall supplies neither arc.
  const floorPlace: number = profile?.reach.round?.[0]?.to ?? raw[0]!;
  const seat: number = sampleSketchStation(raw, rTrunkStart);
  const returnArc = (front: boolean): number[] => {
    const path: AutoMovieVector3Tuple[] = [crotchFloor];
    const stations: number[] = [floorPlace];
    const lengths: number[] = [0];
    const bearing: number = front ? 90 : -90;
    for (let i: number = 0; i <= Math.ceil(rTrunkStart); ++i) {
      const row: number = Math.min(i, rTrunkStart);
      const place: number = sampleSketchStation(raw, row);
      if (place < floorPlace || place > seat) continue;
      if (profile) ptBuf.set(profile.at(place, bearing));
      else sampleSketchInto(trunkSketch, row, front ? trunkC / 2 : 0, false, ptBuf, 0);
      const previous: AutoMovieVector3Tuple = path.at(-1)!;
      const span: number = AutoMovieGeometryMath.hypot(ptBuf[1]! - previous[1], ptBuf[2]! - previous[2]);
      if (span === 0) continue;
      path.push([0, ptBuf[1]!, ptBuf[2]!]);
      lengths.push(lengths.at(-1)! + span);
      stations.push(place);
    }
    // Four edges in each direction close the 32-edge half pelvis
    // against the 40-edge leg. The pole and seat are shared vertices.
    if (path.length < 2) throw new RangeError("The pelvic floor has no return to the hip section.");
    const ids: number[] = [];
    let i: number = 1;
    for (let k: number = 1; k < 4; ++k) {
      const target: number = lengths.at(-1)! * (k / 4);
      while (i + 1 < path.length && lengths[i]! < target) ++i;
      const t: number = (target - lengths[i - 1]!) / (lengths[i]! - lengths[i - 1]!);
      const place: number = stations[i - 1]! + t * (stations[i]! - stations[i - 1]!);
      const a: AutoMovieVector3Tuple = path[i - 1]!;
      const b: AutoMovieVector3Tuple = path[i]!;
      const point: AutoMovieVector3Tuple = profile ? profile.at(place, bearing)
        : [0, a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
      ids.push(builder.addVertexXYZ(0, point[1], point[2], trunkOwner, place, front ? 0.5 : 0));
    }
    return ids;
  };
  const anteriorArc: number[] = returnArc(true);
  const pole: number = builder.addVertexXYZ(0, crotchFloor[1], crotchFloor[2], trunkOwner, floorPlace, 0);
  const perinealBridge: number[] = [...anteriorArc.reverse(), pole, ...returnArc(false)];
  for (const v of perinealBridge) builder.pairMirror(v, v);

  const leftHipLoop: number[] = [];
  for (let c: number = 0; c <= half; ++c) leftHipLoop.push(trunkPelvisLoop[c]!);
  for (const v of perinealBridge) leftHipLoop.push(v);
  builder.recordPath("floor", [trunkPelvisLoop[TRUNK_COLS / 2]!, ...perinealBridge, trunkPelvisLoop[0]!]);
  builder.recordBoundary("hip", leftHipLoop);
  builder.recordBoundary("hip.right", leftHipLoop.map((v) => builder.getMirror(v)));
  const symmetricLegs: boolean = central &&
    LEG_PARTS.every((name) => sketches[`${name}.right`] === undefined);
  {
    const vStart: number = builder.vertexCount;
    const tStart: number = builder.triangleCount;
    buildLegWithFoot(
      builder,
      "left",
      leftHipLoop,
      sketches,
      partIndex,
      seamVertices,
      widths,
      trunkGrid,
      sections,
    );
    if (symmetricLegs) {
      builder.mirrorRegion(vStart, tStart, mirrorOwner);
    } else {
      buildLegWithFoot(
        builder,
        "right",
        builder.beginRightRegion(leftHipLoop),
        sketches,
        partIndex,
        seamVertices,
        rightWidths,
        trunkGrid,
        sections,
      );
      builder.endRightRegion();
    }
  }
  const allSymmetric: boolean = mirror !== undefined && symmetricArms && symmetricLegs;
  phase?.("human.contour");
  const slopes = builder.contour(field, partIndex, mirrorOwner, allSymmetric, notes, accuracyMetres, sketches);
  phase?.("human.finalize");
  const mesh = builder.finalize(parts, notes, deferNormals, allSymmetric);
  certifyHumanContour(mesh, slopes, field, accuracyMetres ?? HUMAN_SKIN_ACCURACY, notes, onClearance);
  return mesh;
}
