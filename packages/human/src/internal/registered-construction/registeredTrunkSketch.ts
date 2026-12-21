import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanTrunkViews,
  IAutoMovieResult,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { humanFinding } from "../model/humanFinding";
import { prepareTrunkSectionFrame } from "./prepareTrunkSectionFrame";

/** Place the editable transverse sections in the bind column before fitting their girths. */
export function registeredTrunkSketch(
  bones: readonly Pick<IAutoMovieHumanCalibrationBone, "bone" | "position">[],
  neutral: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  views: IAutoMovieHumanTrunkViews,
  producer: string,
): IAutoMovieResult<IAutoMovieHumanTrunkViews, ReturnType<typeof humanFinding>, null> {
  const points: AutoMovieVector3Tuple[] = [];
  let unchanged: boolean = true;
  for (const joint of ["hips", "spine", "chest", "neck"] as const) {
    const point: AutoMovieVector3Tuple | undefined = bones.find(
      ({ bone }): boolean => bone === joint,
    )?.position;
    const i: number = points.length;
    const rest: AutoMovieVector3Tuple = neutral[i]!;
    if (!point || !point.every(Number.isFinite) || !rest.every(Number.isFinite) ||
        (i > 0 && (point[1] <= points[i - 1]![1] || rest[1] <= neutral[i - 1]![1])))
      return {
        success: false, value: null,
        errors: [humanFinding(producer, "unsupported", ["bind", joint],
          "a finite, ascending neutral column", "Cannot place the trunk guide.", joint)],
      };
    // The bind path stores metres. Preserve the original sketch bit for
    // bit when every input agrees after that specific encoding round trip.
    const same: boolean = rest.every((x: number, k: number): boolean =>
      x === point[k] || (x / 1000) * 1000 === point[k]);
    if (!same && point[2] !== rest[2])
      return {
        success: false, value: null,
        errors: [humanFinding(producer, "unsupported", ["bind", joint],
          "a sagittal trunk", "A median-plane chart cannot place a lateral bend.", joint)],
      };
    if (!same) unchanged = false;
    points.push(same ? rest : point);
  }
  if (unchanged) return { success: true, value: views };
  const frames: ReturnType<typeof prepareTrunkSectionFrame>[] = [];
  for (let i: number = 0; i < 3; ++i)
    frames.push(prepareTrunkSectionFrame(neutral[i]!, neutral[i + 1]!, points[i]!, points[i + 1]!));

  function place(x: number, y: number): AutoMovieVector3Tuple {
    // Keep the two ends rigid outside the articulated column. The head
    // and pelvic joins retain their offsets when the column length changes.
    if (y <= neutral[0][1] || y >= neutral[3][1]) {
      const i: 0 | 3 = y <= neutral[0][1] ? 0 : 3;
      return [x + (points[i]![0] - neutral[i][0]), y + (points[i]![1] - neutral[i][1]), 0];
    }
    const i: number = y < neutral[1][1] ? 0 : y < neutral[2][1] ? 1 : 2;
    const a = neutral[i]!;
    const b = neutral[i + 1]!;
    const t = (y - a[1]) / (b[1] - a[1]);
    const centre = frames[i]!([x, y, 0]).origin;
    // The two frames agree at a pivot but turn an off-axis contact to
    // different heights. Share the mean displacement at that pivot and
    // fade its correction to zero at midshaft. The terminal joins have
    // just one rigid neighbour, so match its entire displacement.
    const offset = x - (a[0] + t * (b[0] - a[0]));
    const distance = Math.abs(2 * t - 1);
    if (offset === 0 || distance === 0) return centre;
    const pivot = t < 0.5 ? i : i + 1;
    const joint = neutral[pivot]!;
    const at: AutoMovieVector3Tuple = [joint[0] + offset, joint[1], 0];
    const own = frames[i]!(at).origin;
    const terminal = pivot === 0 || pivot === frames.length;
    const other: AutoMovieVector3Tuple = terminal
      ? [points[pivot]![0] + offset, points[pivot]![1], 0]
      : frames[t < 0.5 ? i - 1 : i + 1]!(at).origin;
    const gain = distance * distance * (3 - 2 * distance) * (terminal ? 1 : 0.5);
    return [
      centre[0] + gain * (other[0] - own[0]),
      centre[1] + gain * (other[1] - own[1]),
      0,
    ];
  }

  // ISO tapes stay horizontal. Transport the section centre in the bone
  // frame, then lay its independent width, depth and fullness in that plane.
  const [x, y]: AutoMovieVector3Tuple = place(views.perineum.x, views.perineum.y);
  const sites: IAutoMovieHumanTrunkViews.ISite[] = [];
  let previous: number = y;
  for (const site of views.sites) {
    const halfDepth: number = (site.front - site.back) / 2;
    const sectionBox: IAutoMovieViewSection.IBox = site.sectionBox ?? {
      extents: [halfDepth, site.half, halfDepth, site.half],
    };
    // A shared neck ring is a head-owned boundary. The bind admission
    // already requires an unchanged neck base, even when the seat lies
    // below it on the last moving segment.
    const pinned: boolean = site.site === "neck" && views.connection !== undefined;
    const [centre, height]: AutoMovieVector3Tuple = pinned
      ? [site.back + sectionBox.extents[2], site.y, 0]
      : place(site.back + sectionBox.extents[2], site.y);
    const back: number = centre - sectionBox.extents[2];
    const front: number = back + (sectionBox.extents[0] + sectionBox.extents[2]);
    if (!(height > previous && front > back) || ![height, front, back].every(Number.isFinite))
      return {
        success: false, value: null,
        errors: [humanFinding(producer, "unsupported", ["bind", site.site],
          "ordered sections of finite depth", "The bind folds the trunk sketch.", site.site)],
      };
    previous = height;
    sites.push(pinned ? site : { ...site, y: height, front, back, sectionBox });
  }
  return {
    success: true,
    value: {
      ...views, perineum: { x, y }, sites,
      backProfile: views.backProfile?.map((row): IAutoMovieHumanTrunkViews.IBackProfileItem => {
        const [back, height]: AutoMovieVector3Tuple = place(row.back, row.y);
        return { ...row, back, y: height };
      }),
    },
  };
}
