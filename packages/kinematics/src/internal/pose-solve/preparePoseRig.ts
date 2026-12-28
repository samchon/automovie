import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRelationCovered,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isCoupled } from "../joint-keeping/isCoupled";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { measureCover } from "../rig-asking/measureCover";
import { placeInLink } from "../rig-asking/placeInLink";
import { walkBetweenLinks } from "../rig-asking/walkBetweenLinks";
import type { IPoseProblem } from "./IPoseProblem";
import { prepareComfort } from "./prepareComfort";
import { reachOfRig } from "./reachOfRig";

const DEGREE = 180 / Math.PI;
const SQUARE = 1e-9;

/** Layout for one resolved rig throughout an immutable series of posing questions. */
export function preparePoseRig(rig: IAutoMovieResolvedRig) {
  const linkOf = new Int32Array(rig.coordinates.length).fill(-1);
  const triples: { first: number; sum: () => number | null }[] = [];
  for (const [index, { first, count, joint }] of rig.links.entries()) {
    for (let offset = 0; offset < count; ++offset) linkOf[first + offset] = index;
    if (count !== 3) continue;
    let middle: number | null | undefined;
    triples.push({ first, sum: () => {
      if (middle === undefined) middle = mirrorMiddleSum(rig, joint, first);
      return middle;
    } });
  }
  const loops = rig.couplings.flatMap((coupling, index) => coupling.type === "loop"
    ? [{ coupling, index, links: walkBetweenLinks(rig, coupling.a.link, coupling.b.link) }]
    : []);
  const covers = (rig.rig.relations ?? []).flatMap((relation, index) => {
    if (relation.type !== "covered") return [];
    const cover = measureCover(rig, relation);
    const links = typeof cover === "string" ? [] : walkBetweenLinks(rig, cover.a, cover.b);
    let points: ReturnType<typeof coverPoints> | undefined;
    return [{
      relation, index, cover, links,
      points() {
        points ??= coverPoints(rig, relation);
        return points;
      },
    }];
  });
  let comforts: (IPoseProblem.IComfort | null | undefined)[] | undefined;
  return {
    reach: reachOfRig(rig),
    linkOf,
    triples,
    loops,
    covers,
    comfort(coordinate: number, unit: number) {
      comforts ??= [];
      const prior = comforts[coordinate];
      if (prior !== undefined) return prior;
      const answer = prepareComfort(coordinateFreedomOf(rig, coordinate), unit);
      comforts[coordinate] = answer;
      return answer;
    },
  };
}

/** Twice the angle in degrees between the outer axes about the middle axis, or `null` if ineligible. */
function mirrorMiddleSum(
  rig: IAutoMovieResolvedRig,
  joint: number,
  first: number,
): number | null {
  const { motion } = rig.rig.joints![joint]!;
  if (
    motion.type !== "axes" ||
    motion.axes.some((axis) => axis.motion !== "turn")
  )
    return null;
  for (let offset: number = 0; offset < 3; ++offset) {
    if (rig.coordinates[first + offset]!.by !== null || isCoupled(rig, first + offset))
      return null;
  }
  const [a, b, c] = motion.axes.map(({ direction }) => direction) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  if (
    Math.abs(AutoMovieGeometryVector3.dot(a, b)) > SQUARE ||
    Math.abs(AutoMovieGeometryVector3.dot(b, c)) > SQUARE
  )
    return null;
  return 2 * AutoMovieGeometryMath.atan2(
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(c, a), b),
    AutoMovieGeometryVector3.dot(c, a),
  ) * DEGREE;
}

/** Bring each corner into its link only if some open coordinate separates the sites. */
function coverPoints(
  { rig, sites }: IAutoMovieResolvedRig,
  { of, on }: IAutoMovieRigRelationCovered,
) {
  const siteOf = (
    name: string,
  ): { readonly link: number; readonly at: IAutoMovieRigidTransform; readonly site: IAutoMovieRigSite } | null => {
    const site: IAutoMovieRigSite = rig.sites!.find((one) => one.id === name)!;
    return site.on.type === "link"
      ? {
          link: sites.find((one) => one.id === name)!.link,
          at: site.on.frame,
          site,
        }
      : null;
  };
  const [upper, lower] = [siteOf(of), siteOf(on)];
  if (upper === null || lower === null || lower.site.surface.type !== "patch")
    return [];
  const { surface } = upper.site;
  const [corners, radius] = surface.type === "patch"
    ? [surface.outline.map(({ x, z }) => ({ x, y: 0, z })), 0]
    : surface.type === "line"
      ? [surface.points, surface.radius]
      : [[], 0];
  const outline = lower.site.surface.outline.map(
    ({ x, z }): readonly [number, number] => [x, z],
  );
  return corners.map((corner) => ({
    lower: lower.link,
    upper: upper.link,
    at: lower.at,
    corner: { position: placeInLink(upper.at, corner), rotation: upper.at.rotation },
    outline,
    radius,
  }));
}
