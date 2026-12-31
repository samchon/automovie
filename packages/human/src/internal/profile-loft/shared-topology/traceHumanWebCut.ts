import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { mixPoint } from "./mixPoint";
import { projectHumanSection } from "./projectHumanSection";
import { resolveHumanSectionWall } from "./resolveHumanSectionWall";
import { sampleSketchStation } from "./sampleSketchStation";

/**
 * Cross the complete difference from inside the cut towards the palm
 * or ball. The two transverse axes of the cutter remain ordered under
 * reflection. Use the proximal wall of this passage only. Where the cut
 * runs out into free air the adjoining shaft supplies the guide instead.
 */
export function traceHumanWebCut(
  sketches: Readonly<Record<string, IHumanSkinSketch>>, first: string, right: boolean,
  partIndex: ReadonlyMap<string, number>, sections?: IHumanJoinSections,
) {
  const base = first + "Web";
  const name = right ? base + ".right" : base;
  const cut = sketches[name] ?? sketches[base];
  const owner = partIndex.get(name);
  if (!cut || owner === undefined || !sections) return undefined;
  const ring = cut.rows.at(-1)!;
  const placed = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => right ? [-p[0], p[1], p[2]] : p;
  const width: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(placed(ring[0]!), placed(ring[ring.length / 2]!));
  const across = AutoMovieGeometrySolidVector.unit(width);
  if (!across) return undefined;
  const upper: AutoMovieVector3Tuple = placed(ring[ring.length / 4]!);
  const lower: AutoMovieVector3Tuple = placed(ring[3 * ring.length / 4]!);
  const through: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(upper, lower);
  const centre: AutoMovieVector3Tuple = mixPoint(upper, lower, 0.5);
  const gap: number = AutoMovieGeometrySolidVector.norm(width);
  const floor: AutoMovieVector3Tuple | undefined = cut.start && placed(cut.start);
  const distal = floor && AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(centre, floor));
  const sample = (
    top: AutoMovieVector3Tuple, bottom: AutoMovieVector3Tuple, t: number,
  ): IManifoldVertexSample | undefined => {
    const root: AutoMovieVector3Tuple = mixPoint(top, bottom, t);
    const offset: number = AutoMovieGeometrySolidVector.dot(through, AutoMovieGeometrySolidVector.sub(top, bottom)) >= 0 ? 0.5 - t : t - 0.5;
    const air: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(centre, AutoMovieGeometrySolidVector.scale(through, offset));
    // The palm or ball course can already lie inside the removed
    // volume. Follow its ray through the proximal cap in that case.
    const delta: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(air, root);
    const axis = distal && AutoMovieGeometrySolidVector.dot(delta, distal) <= 0 ? distal : AutoMovieGeometrySolidVector.unit(delta);
    if (!axis || sections.field(air).distance <= 0) return undefined;
    const reach: number = Math.max(AutoMovieGeometrySolidVector.dot(delta, axis),
      floor ? AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(air, floor), axis) + gap / 2 : 0);
    const projection = projectHumanSection(sections.field.project, air, axis, reach, sections.accuracyMm);
    let index: number = projection.boundaries.length - 1;
    while (index >= 0 && projection.boundaries[index]!.t > 0) --index;
    const wall = projection.boundaries[index];
    if (!wall?.exit || !wall.cut || wall.part !== name) return undefined;
    if (wall.t < -reach) return undefined;
    const hit = resolveHumanSectionWall(sections, projection, index, air, axis, reach);
    if (!hit || hit.t >= 0 || hit.t < -reach) {
      sections.notes.push({
        node: name, contract: "the web floor meets the proximal wall of its cut",
        detail: `At thickness fraction ${t}, the cut at ${-wall.t} mm from the rim has no resolved exit within ${reach} mm at ${sections.accuracyMm} mm accuracy.`,
      });
      return undefined;
    }
    const previous = projection.boundaries[index - 1];
    const span: number = Math.min(-hit.t, reach + hit.t, previous ? (hit.t - previous.t) / 2 : Infinity);
    if (span <= 0) return undefined;
    const row = hit.reading.station;
    return {
      pos: hit.point, owner, station: cut.places ? sampleSketchStation(cut.places, row) : row,
      share: hit.reading.share, webFibre: AutoMovieGeometrySolidVector.scale(axis, span),
    };
  };
  return { sample, opening: { point: centre, gap, across } };
}
