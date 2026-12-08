import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootMalleolusWindow,
} from "@automovie/interface";

import { HUMAN_FOOT_GEOMETRY_TWO_PI } from "../foot-geometry/HUMAN_FOOT_GEOMETRY_TWO_PI";
import { humanFootGeometryWrap } from "../foot-geometry/humanFootGeometryWrap";
import { HUMAN_FOOT_MALLEOLUS_BUMP_WINDOW } from "../foot-malleolus-bump/HUMAN_FOOT_MALLEOLUS_BUMP_WINDOW";

/** The place of a malleolus's window. */
export function humanFootMalleolusWindowOf(
  input: IAutoMovieHumanFootMalleolusWindow.IInput,
): IAutoMovieHumanFootMalleolusWindow.IPlace {
  const body: IAutoMovieHumanFootBody.IBody = input.body;
  const height: number = input.height * input.frame.H;

  // The station where the border's guide reaches the malleolus's height.
  let lo: number = body.fan.square;
  let hi: number = body.fan.end;
  for (let i: number = 0; i < BISECTIONS; i++) {
    const mid: number = 0.5 * (lo + hi);
    if (body.guide(input.which, mid)[1] < height) lo = mid;
    else hi = mid;
  }
  const station: number = 0.5 * (lo + hi);

  // The guide's pace there, to turn the window's reach into stations.
  const at: Vec3 = body.guide(input.which, station);
  const near: Vec3 = body.guide(
    input.which,
    Math.min(body.fan.end, station + 1),
  );
  const perMm: number = 1 / Math.max(1e-3, Math.hypot(...AutoMovieEngineSolidVector.sub(near, at)));

  // The reach round the section, in phase, from the section's perimeter.
  const section: IAutoMovieHumanFootBody.ISection = body.section(station);
  const ring: Vec3[] = section.ring;
  let perimeter: number = 0;
  ring.forEach((p: Vec3, i: number): void => {
    perimeter += Math.hypot(...AutoMovieEngineSolidVector.sub(ring[(i + 1) % ring.length]!, p));
  });
  const reach: number = HUMAN_FOOT_MALLEOLUS_BUMP_WINDOW * input.radius;
  const centre: number =
    input.which === "lateral" ? section.lateral : section.medial;
  const half: number = (reach / perimeter) * HUMAN_FOOT_GEOMETRY_TWO_PI;
  const left: [number, number] = [
    humanFootGeometryWrap(centre - half),
    humanFootGeometryWrap(centre + half),
  ];

  return {
    stations: [station - reach * perMm, station + reach * perMm],
    phases:
      input.sign === 1
        ? left
        : [humanFootGeometryWrap(HUMAN_FOOT_GEOMETRY_TWO_PI - left[1]), humanFootGeometryWrap(HUMAN_FOOT_GEOMETRY_TWO_PI - left[0])],
  };
}

type Vec3 = AutoMovieVector3Tuple;

/**
 * Bisections that close the station where a border reaches a height.
 */
const BISECTIONS: number = 48;
