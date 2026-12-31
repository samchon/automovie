import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_KNUCKLE_PLACE } from "../../measure-landmarks/HUMAN_KNUCKLE_PLACE";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_HAND_WEB } from "../limb/HUMAN_HAND_WEB";
import { humanReliefPlaces } from "../limb/humanReliefPlaces";
import { ARM_COLS } from "./ARM_COLS";
import { FINGER_NAMES } from "./FINGER_NAMES";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import { alignSketchColumnsToLoop } from "./alignSketchColumnsToLoop";
import { buildDigitTube } from "./buildDigitTube";
import { findRowByPlace } from "./findRowByPlace";
import { fitHumanJoin } from "./fitHumanJoin";
import { focusHumanRelief } from "./focusHumanRelief";
import { insertHumanReliefCourses } from "./insertHumanReliefCourses";
import { locateHumanArmTape } from "./locateHumanArmTape";
import { placeHumanDeltoidRails } from "./placeHumanDeltoidRails";
import { placeHumanRails } from "./placeHumanRails";
import { prepareHumanWristJoin } from "./prepareHumanWristJoin";
import { readDigitSection } from "./readDigitSection";
import { readHumanWeb } from "./readHumanWeb";
import { recordWeb } from "./recordWeb";
import { registerHumanRim } from "./registerHumanRim";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { reverseLoop } from "./reverseLoop";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { seedWeb } from "./seedWeb";
import { sketchRingCenter } from "./sketchRingCenter";
import { traceHumanWebCut } from "./traceHumanWebCut";
import { transportHumanColumns } from "./transportHumanColumns";
import { webColumns } from "./webColumns";
import { webExit } from "./webExit";

const FINGER_SPANS = [6, 4, 4, 6] as const;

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
  // A free arm section has no trunk folds. Its first column and
  // winding carry no information about the axilla or cap.
  const seated = shoulderHoleLoop.some((v) => builder.getOwner(v) !== armOwner);
  const shoulderMarks = [4, 14, 24, 34] as const;
  const armCols: Float64Array = alignSketchColumnsToLoop(
    armSketch, rShoulderMid, holePts, mirrorArm, seated ? shoulderMarks : undefined,
  );
  const angles = armSketch.wristBearings;
  // Invert the same continuous bearing map as the seated shoulder.
  // The last interval crosses column zero. A folded drawing cannot
  // supply a unique inverse, so leave its original columns in place.
  const firstAngle: number = angles?.[0] ?? 0;
  const unwrapped: number[] | undefined = angles?.map((angle) =>
    angle - 360 * Math.floor((angle - firstAngle) / 360));
  unwrapped?.push(firstAngle + 360);
  const ordered: number[] | undefined = unwrapped?.every((angle, i, all) => i === 0 || angle > all[i - 1]!)
    ? unwrapped : undefined;
  const shoulder = seated && placeHumanDeltoidRails(armSketch, armPlaces, armCols, shoulderMarks, isRight, sections, ordered);

  const fingerData = FINGER_NAMES.map((name) => {
    const sketch: IHumanSkinSketch =
      (isRight ? sketches[`${name}.right`] : undefined) ?? sketches[name]!;
    const nail: IHumanSkinSketch =
      (isRight ? sketches[`${name}Nail.right`] : undefined) ?? sketches[`${name}Nail`]!;
    const mirror: boolean = isRight;
    return { name, sketch, nail, mirror };
  });
  const fingerCuts = fingerData.slice(0, -1).map(({ name }) =>
    traceHumanWebCut(sketches, name, isRight, partIndex, sections));
  const fingerWebs = fingerData.slice(1).map((b, i) => fingerCuts[i]?.opening ??
    readHumanWeb(readDigitSection(fingerData[i]!.sketch, mirrorArm), readDigitSection(b.sketch, mirrorArm)));
  const palm = webColumns(armSketch, rPalmEnd, mirrorArm, armCols, fingerData, fingerWebs, FINGER_SPANS);

  const thumbSketch: IHumanSkinSketch =
    (isRight ? sketches["thumb.right"] : undefined) ?? sketches.thumb!;
  const mirrorThumb: boolean = isRight;
  const thumbMidRoot: AutoMovieVector3Tuple = sketchRingCenter(
    thumbSketch,
    findRowByPlace(resolveSketchPlaces(thumbSketch), HUMAN_HAND_WEB.thumb[1]),
    mirrorThumb,
  );
  const ptBuf: Float64Array = new Float64Array(3);
  const palmTestRow: number = findRowByPlace(armPlaces, thumbPlace);
  let bestThumbC: number = 0;
  let bestThumbD2: number = Infinity;
  for (let c: number = 0; c < armC; ++c) {
    sampleSketchInto(armSketch, palmTestRow, c, mirrorArm, ptBuf, 0);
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
  // Keep the order of the shoulder but use the palm's own sampling.
  // A broad or narrow axillary strip must not change the thumb opening.
  const step = armCols[1]! - armCols[0]!;
  const direction = Math.sign(step - armC * Math.round(step / armC));
  const radial: Float64Array = Float64Array.from(armCols, (_, k) =>
    (bestThumbC + direction * armC * k / ARM_COLS + armC) % armC);
  const wristTravel: Float64Array = transportHumanColumns(armCols, radial, armC);
  const palmTravel: Float64Array = transportHumanColumns(radial, palm ?? radial, armC);
  const held: readonly number[] = armSketch.profile?.tapes ?? [];
  const upperArm: number = locateHumanArmTape(held, 1.5, 0.1);
  const elbow: number = locateHumanArmTape(held, 1.998, 0.04);
  // The square tape 50 mm above the epicondyles projects to a different
  // bone station on each arm. An intervening authored section or a short
  // humerus can leave this interval without the additional tape.
  const proximal: number | undefined = held.find((p) => p > upperArm && p < elbow);
  // drawArm publishes the two distal planes in bone order. A fitted
  // stylion or forearm belly can leave its nominal station's vicinity.
  const distal: readonly number[] = held.filter((place) => place > 2);
  const paired: boolean = hand !== undefined && armSketch.wristEnd !== undefined && distal.length === 2;
  const forearm: number = paired ? distal[0]! : locateHumanArmTape(held, 2.21, 0.06);
  const wrist: number = paired ? distal[1]! : locateHumanArmTape(held, 2.98, 0.08);
  // The independently fitted palm can overlap the forearm tape. Its
  // projection bounds the last exposed arm section on every bearing.
  // Preserve both chart addresses irrespective of the centre ordering.
  const approach: number = Math.min(armSketch.wristEnd ?? Infinity, wrist - (wrist - forearm) / 13);
  // The proximal palm tape sits behind the radial tape. Its physical
  // place is on the palm itself, outside the arm's coordinate interval.
  const palmWristRow: number = 38;
  const cubital = sketches["cubitalCrease" + suffix] ?? sketches.cubitalCrease;
  const olecranon = sketches["olecranon" + suffix] ?? sketches.olecranon;
  const crease = cubital?.relief;
  const facet = olecranon?.relief;
  const fold: number = crease?.place ?? elbow - (elbow - upperArm) / 10;
  const approachRows: [number, number][] = [];
  let proximalRow: number | undefined;
  if (proximal !== undefined) {
    // Keep at least one interval on either side. The relief pass adds
    // the crease independently if the tape coincides with or follows it.
    proximalRow = proximal < fold
      ? 12 + Math.min(8, Math.max(1, Math.round(9 * (proximal - upperArm) / (fold - upperArm))))
      : 21;
    approachRows.push([proximalRow, proximal]);
  }
  if (proximalRow !== 21) approachRows.push([21, fold]);
  const rows = placeHumanRails(armPlaces, [
    [0, start], [3, acromion], [4, crest], [6, axilla], [12, upperArm],
    ...approachRows, [22, elbow],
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
  const common: number = clear < upperArm ? 12
    : proximalRow !== undefined && proximal !== undefined && clear < proximal ? proximalRow : 22;
  if (common !== 12) sections?.notes.push({
    node: `arm${suffix}`, contract: "the axillary fold clears the upper-arm tape",
    detail: `The inner arm emerges at station ${clear}, at or below the upper-arm tape at ${upperArm}. Continued its buried portion to station ${sampleSketchStation(armPlaces, rows[common]!)}.`,
  });
  const release: number = sampleSketchStation(armPlaces, rows[common]!);
  const topY: number = Math.max(...holePts.map((p) => p[1]));
  const bottomY: number = Math.min(...holePts.map((p) => p[1]));
  const height: number = Math.max(1, topY - bottomY);
  const column = (r: number, k: number): number => {
    const at = (j: number): number => {
      if (shoulder && r < 6) {
        if (r <= 3) return shoulder.cap[j]!;
        if (r === 4) return shoulder.crest[j]!;
        return (shoulder.crest[j]! + armCols[j]!) / 2;
      }
      return armCols[j]!
        + wristTravel[j]! * Math.max(0, Math.min(1, (r - 6) / (wristArrival - 6)))
        + palmTravel[j]! * Math.max(0, (r - 46) / 3);
    };
    const i: number = Math.floor(k);
    const base: number = at(i);
    const turn: number = k === i ? 0 : at((i + 1) % ARM_COLS) - base;
    return (base + (turn - armC * Math.round(turn / armC)) / 2 + 2 * armC) % armC;
  };
  const bearing = (col: number): number => {
    if (!angles) return col * 360 / armC;
    const a: number = Math.floor(col);
    const delta: number = angles[(a + 1) % armC]! - angles[a]!;
    return angles[a]! + (col - a) * (delta - 360 * Math.round(delta / 360));
  };
  const elbowRails = insertHumanReliefCourses(armPlaces, rows, 12, 26, cubital, olecranon);
  const armStations: Float64Array = Float64Array.from(elbowRails.courses, ({ row }) =>
    sampleSketchStation(armPlaces, row));
  const elbowTurns = elbowRails.courses.map(({ row, index }) => elbowRails.features(row).map((mark) =>
    focusHumanRelief(mark, ARM_COLS * 2, (k) => bearing(column(index, k / 2)))));
  const wristJoin = hand && prepareHumanWristJoin(armSketch, wrist, sampleSketchStation(armPlaces, rows[42]!),
    Float64Array.from({ length: ARM_COLS * 2 }, (_, c) => column(palmWristRow, (ARM_COLS - c / 2) % ARM_COLS)),
    bearing, isRight, sections);
  // The thumb has its own window. Its distal edge borders the first
  // interosseous pad, outside the comb shared by the other four digits.
  const thumbCut = traceHumanWebCut(sketches, "thumb", isRight, partIndex, sections);
  const thumbEdge = (k: number): AutoMovieVector3Tuple => {
    const col = column(46, k);
    const palmAt = armSketch.profile?.palmAt;
    if (hand && palmAt) {
      const point = palmAt(sampleSketchStation(armPlaces, rows[46]!), col);
      return isRight ? [-point[0], point[1], point[2]] : point;
    }
    sampleSketchInto(armSketch, rows[46]!, col, mirrorArm, ptBuf, 0);
    return [ptBuf[0]!, ptBuf[1]!, ptBuf[2]!];
  };
  const thumbFloor = new Map<number, IManifoldVertexSample>();
  const hasThumbWeb: boolean = sections !== undefined && partIndex.has("thumbWeb" + suffix);
  let thumbExit: ReturnType<typeof readHumanWeb>;
  if (hasThumbWeb) {
    const top = thumbEdge(2);
    const bottom = thumbEdge(ARM_COLS - 2);
    for (let step = 1; step < 4; ++step) {
      const site: IManifoldVertexSample | undefined = thumbCut?.sample(top, bottom, step / 4);
      if (site) thumbFloor.set((ARM_COLS - 2 + step) % ARM_COLS, site);
    }
    // A free shoulder of the cut still borders the first cleft. Give
    // only its missing fibres the gap between the two exposed shafts.
    if (thumbFloor.size < 3) {
      thumbExit = webExit(builder, sections, thumbCut?.opening, thumbSketch, fingerData[0]!.sketch,
        mirrorArm, "thumb", "index", widths.thumb, HUMAN_HAND_WEB.thumb[1]);
      if (thumbExit) {
        const station: number = sampleSketchStation(armPlaces, rows[46]!);
        for (let step: number = 1; step < 4; ++step) {
          const c: number = (ARM_COLS - 2 + step) % ARM_COLS;
          if (!thumbFloor.has(c))
            thumbFloor.set(c, seedWeb(builder, thumbExit, top, bottom, step / 4, armOwner, station));
        }
      }
    }
  }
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
      const web = r === 46 ? thumbFloor.get(c) : undefined;
      if (web) return builder.addVertex(web);
      const k: number = (ARM_COLS - c) % ARM_COLS;
      const k0: number = Math.floor(k);
      const k1: number = (k0 + 1) % ARM_COLS;
      const y: number = c % 1 === 0 ? holePts[k0]![1] : (holePts[k0]![1] + holePts[k1]![1]) / 2;
      const depth: number = (topY - y) / height;
      // At the crest the hard station is the upper-arm cap. Along the
      // underside it is the first exposed axillary section. Both paths
      // rejoin the same upper-arm tape without a reversed station.
      const inner: number = !seated || k === shoulderMarks[1] ? 0 : k === shoulderMarks[3] ? 1 : depth * depth * (3 - 2 * depth);
      // Interpolate physical stations. A fractional index into an
      // adaptively sampled drawing has no fixed length on the bone.
      const authored: number = armStations[course]!;
      const station: number = r >= common || release <= acromion ? authored
        : authored + inner * (clear - acromion) * (release - authored) / (release - acromion);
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
        const turns = elbowTurns[course]!;
        const original: number = bearing(colF);
        const angle: number = ordered && turns.length
          ? turns.reduce((value, turn) => turn(value), original) : original;
        const source: number = ordered && angle !== original
          ? findRowByPlace(ordered, angle - 360 * Math.floor((angle - firstAngle) / 360)) : colF;
        const [x, y, z] = armSketch.profile.at(station, angle);
        return builder.addVertexXYZ(isRight ? -x : x, y, z, armOwner, station, source / armC);
      }
      const rf: number = station === authored ? row : findRowByPlace(armPlaces, station);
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
  if (proximalRow !== undefined) {
    if (common <= proximalRow) builder.recordBoundary(`proximalElbow.girth${suffix}`, ring(proximalRow));
    else sections?.notes.push({
      node: `arm${suffix}`, contract: "the proximal elbow tape lies clear of the flank",
      detail: `The inner arm remains buried through station ${proximal}. The first clear station is ${clear}. The proximal girth is unresolved.`,
    });
  }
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
  const thumbApproach = new Map<number, AutoMovieVector3Tuple>();
  if (hasThumbWeb) {
    const ids = Array.from({ length: 5 }, (_, k) =>
      armGrid[elbowRails.at(46) * ARM_COLS + (ARM_COLS - 2 + k) % ARM_COLS]!);
    recordWeb(builder, "thumb.web" + suffix, ids, thumbExit ?? thumbCut?.opening, thumbApproach, new Map());
    for (const id of ids) seamVertices.add(id);
  }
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
    undefined,
    thumbApproach,
  );

  builder.recordBoundary(`palm${suffix}`, topLoop);
  const palmApproach: Map<number, number> = new Map(topLoop.map((v, k) =>
    [v, armGrid[elbowRails.at(48) * ARM_COLS + (ARM_COLS - k) % ARM_COLS]!]));
  const palmStation: number = sampleSketchStation(armPlaces, rPalmEnd, false);
  const fingerExits = fingerWebs.map((web, i) =>
    webExit(builder, sections, web, fingerData[i]!.sketch, fingerData[i + 1]!.sketch, mirrorArm,
      fingerData[i]!.name, fingerData[i + 1]!.name, widths.fingers, HUMAN_HAND_WEB.fingers[1]));
  const fingerApproaches = fingerData.map(() => new Map<number, AutoMovieVector3Tuple>());
  const fingerRoots: number[][] = builder.splitRingComb(
    topLoop,
    FINGER_SPANS,
    4,
    (i, step, total, topV, botV) => seedWeb(builder, fingerExits[i], builder.getPosition(topV),
      builder.getPosition(botV), step / total, armOwner, palmStation, fingerCuts[i]),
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

function square(x: number): number {
  return x * x;
}
