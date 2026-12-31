import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_HAND_WEB } from "../limb/HUMAN_HAND_WEB";
import { DIGIT_EXIT } from "./DIGIT_EXIT";
import type { FINGER_NAMES } from "./FINGER_NAMES";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import type { TOE_NAMES } from "./TOE_NAMES";
import { alignSketchColumnsToLoop } from "./alignSketchColumnsToLoop";
import { findNearestRowAlongColumn } from "./findNearestRowAlongColumn";
import { findRowByPlace } from "./findRowByPlace";
import { fitHumanJoin } from "./fitHumanJoin";
import { focusHumanRelief } from "./focusHumanRelief";
import { humanNailAngles } from "./humanNailAngles";
import { insertHumanNail } from "./insertHumanNail";
import { layHumanDigitRails } from "./layHumanDigitRails";
import { mixPoint } from "./mixPoint";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { resolveSketchPlaces } from "./resolveSketchPlaces";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { sketchRingCenter } from "./sketchRingCenter";
import { transportHumanColumns } from "./transportHumanColumns";

/**
 * Stitch an exposed digit and nail plate to a common web or thumb rim.
 */
export function buildDigitTube(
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
  const minStartPlace: number = digit === "thumb" ? HUMAN_HAND_WEB.thumb[1] : DIGIT_EXIT;
  const rBase: number = findRowByPlace(places, minStartPlace);
  const rEnd: number = rCount - 1;

  const rootPts: AutoMovieVector3Tuple[] = rootLoop.map((v) => builder.getPosition(v));
  const colMap: Float64Array = alignSketchColumnsToLoop(digitSketch, rBase, rootPts, mirrorX);

  const bed = digitSketch.places && nailSketch.nail;
  const shaftEnd: number = bed === undefined ? rEnd : findRowByPlace(places, bed.places[0]!);
  if (shaftEnd <= rBase)
    throw new RangeError(`${digit}${suffix} has no free shaft between station ${minStartPlace} and ${sampleSketchStation(places, shaftEnd)}.`);
  const extensor = sketches[`${digit}Extensor${suffix}`] ?? sketches[`${digit}Extensor`];
  const crease = sketches[`${digit}Crease${suffix}`] ?? sketches[`${digit}Crease`];
  const { rows, progress, marks, features } = layHumanDigitRails(
    digitSketch, places, sampleSketchStation(places, rBase), sampleSketchStation(places, shaftEnd),
    ringCount, bed !== undefined, extensor, crease,
  );
  // Restrict the free end of each web to the first unmeasured span.
  // The next complete ring stays on the same bone plane on every ray.
  const rMaxSearch: number = rows[1]!;
  const nextStation: number = sampleSketchStation(places, rows[2]!);
  const collarStations: Float64Array = new Float64Array(m);
  for (let k: number = 0; k < m; ++k) {
    const rp = rootPts[k]!;
    const exit: number = findNearestRowAlongColumn(
      digitSketch,
      colMap[k]!,
      rp[0],
      rp[1],
      rp[2],
      rBase,
      rMaxSearch,
      mirrorX,
    );
    collarStations[k] = (sampleSketchStation(places, exit) + nextStation) / 2;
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
    const place: number = sampleSketchStation(places, uniformR);
    const mark = marks.get(uniformR);
    const phase = progress[i + 1]!;
    const bearing = (k: number): number => (colMap[k]! + twist[k]! * phase) * 360 / cCount;
    const turns = features(uniformR).map((mark) => focusHumanRelief(mark, m, bearing));
    const ringCenter: AutoMovieVector3Tuple | undefined = !bed && sections && i > 0
      ? sketchRingCenter(digitSketch, uniformR, mirrorX) : undefined;
    const nextLoop: number[] = new Array<number>(m);

    for (let k: number = 0; k < m; ++k) {
      const col: number = turns.length ? turns.reduce((angle, turn) => turn(angle), bearing(k)) * cCount / 360
        : bed === undefined ? colMap[k]! : (colMap[k]! + twist[k]! * phase + cCount * 2) % cCount;
      const station: number = i === 0 ? collarStations[k]! : place;
      // A chord across two digit bearings shortens a measured girth.
      // The fitted profile already contains the bank and the clearance
      // from the adjacent toe in the actual phalangeal frame.
      if (digitSketch.profile && digitSketch.places) {
        const p: AutoMovieVector3Tuple = digitSketch.profile.at(station, col * 360 / cCount);
        ptBuf.set(p);
        if (mirrorX) ptBuf[0] = -p[0];
      } else {
        const rf: number = i === 0 ? findRowByPlace(places, station) : uniformR;
        sampleSketchInto(digitSketch, rf, col, mirrorX, ptBuf, 0);
      }
      const x: number = ptBuf[0]!;
      const y: number = ptBuf[1]!;
      const z: number = ptBuf[2]!;
      // A custom plate has no bed coordinates. Follow the shaft radius
      // up to the first exit of the complete digit, including its crease
      // and extensor. A nail across a gap cannot take over this column.
      const wall = sections && !bed ? readHumanJoinWall(
        sections, ringCenter ?? sketchRingCenter(digitSketch, findRowByPlace(places, station), mirrorX), [x, y, z],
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
