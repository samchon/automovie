import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_LEG_FORM } from "../limb/HUMAN_LEG_FORM";
import { HUMAN_TOE_WEB } from "../limb/HUMAN_TOE_WEB";
import { humanReliefPlaces } from "../limb/humanReliefPlaces";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import type { IHumanJoinWidths } from "./IHumanJoinWidths";
import { LEG_COLS } from "./LEG_COLS";
import { TOE_NAMES } from "./TOE_NAMES";
import { alignSketchColumnsToLoop } from "./alignSketchColumnsToLoop";
import { buildDigitTube } from "./buildDigitTube";
import { findRowByPlace } from "./findRowByPlace";
import { fitHumanHipReturn } from "./fitHumanHipReturn";
import { fitHumanJoin } from "./fitHumanJoin";
import { focusHumanRelief } from "./focusHumanRelief";
import { insertHumanReliefCourses } from "./insertHumanReliefCourses";
import { placeHumanAnkleRails } from "./placeHumanAnkleRails";
import { placeHumanHipRails } from "./placeHumanHipRails";
import { placeHumanRails } from "./placeHumanRails";
import { readDigitSection } from "./readDigitSection";
import { readHumanWeb } from "./readHumanWeb";
import { recordWeb } from "./recordWeb";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { reverseLoop } from "./reverseLoop";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { seedWeb } from "./seedWeb";
import { sketchRingCenter } from "./sketchRingCenter";
import { traceHumanExposure } from "./traceHumanExposure";
import { traceHumanWebCut } from "./traceHumanWebCut";
import { transportHumanColumns } from "./transportHumanColumns";
import { webColumns } from "./webColumns";
import { webExit } from "./webExit";

const FOOT_COLS: number = 48;
const LEG_BOUNDARIES: Readonly<Record<number, string>> = {
  6: "thigh", 15: "midThigh", 21: "freeThigh", 25: "distalThigh",
  29: "lowerThigh", 31: "knee", 33: "lowerPatella", 35: "tibialTuberosity",
  41: "calf", 59: "ankleTape",
};

const TOE_SPANS = [6, 4, 4, 4, 6] as const;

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
    return { name, sketch, nail, mirror };
  });
  const toeCuts = toeData.slice(0, -1).map(({ name }) =>
    traceHumanWebCut(sketches, name, isRight, partIndex, sections));
  const toeWebs = toeData.slice(1).map((b, i) => toeCuts[i]?.opening ??
    readHumanWeb(readDigitSection(toeData[i]!.sketch, mirrorFoot), readDigitSection(b.sketch, mirrorFoot)));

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
  const footStations: Float64Array = Float64Array.from(archRails.courses, ({ row }) =>
    sampleSketchStation(footPlaces, row));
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
          const p = footSketch.profile.at(footStations[course]!, colF * 360 / footC);
          ptBuf.set(p);
          if (mirrorFoot) ptBuf[0] = -p[0];
        } else sampleSketchInto(footSketch, rf, colF, mirrorFoot, ptBuf, 0);
        return builder.addVertexXYZ(
          ptBuf[0]!, ptBuf[1]!, ptBuf[2]!, footOwner, footStations[course]!, colF / footC,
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
      toeData[i]!.name, toeData[i + 1]!.name, widths.toes, HUMAN_TOE_WEB.to));
  const toeApproaches = toeData.map(() => new Map<number, AutoMovieVector3Tuple>());
  const toeRoots: number[][] = builder.splitRingComb(
    forefootLoop,
    TOE_SPANS,
    4,
    (i, step, total, topV, botV) => seedWeb(builder, toeExits[i], builder.getPosition(topV),
      builder.getPosition(botV), step / total, footOwner, footDistalStation, toeCuts[i]),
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
