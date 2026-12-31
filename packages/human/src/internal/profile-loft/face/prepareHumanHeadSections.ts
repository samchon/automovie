import {
  AutoMovieGeometryPchip64,
  AutoMovieGeometryPchipField64,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanHead } from "./IHumanHead";

interface ISite {
  readonly place: number;
  readonly direction: number;
}

interface ICourse {
  readonly place: number;
  readonly sites: readonly ISite[];
}

const site = HUMAN_HEAD_SITES.landmarks;

/**
 * Draw each course in the plane of bearing and axial station before
 * projecting it onto the fitted head. The median and the ear meridian
 * keep the same phase. The jaw and the throat have independent curves.
 */
const courses: readonly ICourse[] = [
  { place: HUMAN_HEAD_SITES.chin, sites: [] },
  { place: site.pogonion.place, sites: [] },
  { place: site.nape.place, sites: [] },
  { place: site.sublabiale.place, sites: [site.jowl, site.chinSide, site.chinFold] },
  { place: site.masseter.place, sites: [] },
  { place: site.labraleInferius.place, sites: [] },
  { place: site.stomion.place, sites: [site.buccal, site.mouthSide] },
  { place: site.labraleSuperius.place, sites: [] },
  { place: site.mastoid.place, sites: [] },
  { place: site.lipSide.place, sites: [site.lipSide, site.lipFront] },
  { place: site.subnasale.place, sites: [] },
  { place: site.cheekFront.place, sites: [] },
  { place: site.alarBase.place, sites: [site.alarSide, site.alarBase] },
  { place: site.malar.place, sites: [site.zygion, site.malar, site.cheekbone, site.subpupil] },
  { place: site.orbitale.place, sites: [site.orbitale, site.noseSide] },
  { place: site.noseWall.place, sites: [] },
  { place: site.sellion.place, sites: [site.orbitSide, site.noseRoot] },
  { place: site.nasion.place, sites: [] },
  { place: site.supraorbitale.place, sites: [site.zygofrontale, site.supraorbitale, site.browHead] },
  { place: site.glabella.place, sites: [site.superciliare] },
  { place: site.frontotemporale.place, sites: [] },
  { place: site.eurion.place, sites: [] },
  { place: site.opisthocranion.place, sites: [] },
];

/**
 * Draw the transverse guides in bearing and station coordinates.
 *
 * A monotone cubic through the actual stations preserves their order
 * even where the jaw compresses the rows below the mouth. Interpolating
 * offsets independently can give a negative axial derivative there.
 */
export function prepareHumanHeadSections(
  from: number,
  jaw: IHumanHead["jaw"],
  turns: readonly number[],
) {
  const throat = site.cervical.place;
  const border = site.menton.place;
  const levels = [from, throat, border, ...courses.map(({ place }) => place)];
  const guides = courses.map(({ place, sites }) => {
    if (!sites.length) return undefined;
    const bearings: number[] = [0, ...sites.map((point) => point.direction), 90];
    const stations: number[] = [place, ...sites.map((point) => point.place), place];
    const slopes: number[] = AutoMovieGeometryPchip64.slopes(bearings, stations);
    // Both continuations are level, towards the nape and across the mirror.
    slopes[slopes.length - 1] = 0;
    slopes[0] = 0;
    return new AutoMovieGeometryPchip64(bearings, stations, slopes);
  });
  // The face search reads a complete row. The neck and vault searches
  // can reject a station after a single meridian. Keep one adjacent
  // support across each split for the original two-secant slopes.
  const vault = levels.indexOf(site.frontotemporale.place);
  const lower = levels.slice(0, 4);
  const upper = levels.slice(vault - 1);
  const face = levels.slice(1, vault + 2);
  const rows = face.map((): number[] => []);
  const columns = new Map<number, {
    readonly index: number;
    readonly neck: AutoMovieGeometryPchip64;
    readonly vault: AutoMovieGeometryPchip64;
  }>();
  for (const turn of turns) {
    const folds = jaw(turn);
    const column: number[] = [from, folds.place, folds.border];
    for (const [i, { place }] of courses.entries()) {
      // Release the mandibular offset over the lower face. The
      // posterior meridians retain their own nape and occipital arcs.
      if (place < site.sublabiale.place) {
        column.push(place + (folds.border - border) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(site.sublabiale.place, border, place));
        continue;
      }
      column.push(turn > 0 && turn < 90 ? guides[i]?.at(turn) ?? place : place);
    }
    if (column.every((level, i) => level === levels[i])) continue;
    columns.set(turn, {
      index: rows[0]!.length,
      neck: new AutoMovieGeometryPchip64(lower, column.slice(0, lower.length)),
      vault: new AutoMovieGeometryPchip64(upper, column.slice(vault - 1)),
    });
    for (let i = 0; i < rows.length; ++i) rows[i]!.push(column[i + 1]!);
  }
  const field = columns.size ? new AutoMovieGeometryPchipField64(face, rows) : undefined;
  let station: number | undefined;
  let row: number[] | undefined;
  const along = (place: number, turn: number): number => {
    if (place >= site.eurion.place) return place;
    const column = columns.get(turn);
    if (!column) return place;
    if (place < border) return column.neck.at(place);
    if (place >= site.frontotemporale.place) return column.vault.at(place);
    if (!row || place !== station) {
      row = field!.at(place);
      station = place;
    }
    return row[column.index]!;
  };
  return { levels, along };
}
