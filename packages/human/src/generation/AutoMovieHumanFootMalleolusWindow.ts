import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootMalleolusWindow,
} from "@automovie/interface";

import { AutoMovieHumanFootGeometry } from "./AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootMalleolusBump } from "./AutoMovieHumanFootMalleolusBump";

/**
 * Where a malleolus's relief window stands on the body's chain: the stations
 * and phases it covers, from the border's guide, the section's perimeter and
 * the malleolus's radius.
 *
 * The window is centred where the border's guide reaches the malleolus's
 * height (found by bisection over the turn fan's stations); its reach is
 * {@link AutoMovieHumanFootMalleolusBump.WINDOW} radii. In stations the reach
 * is the radius over the guide's pace (mm of guide per station there); in
 * phase it is the radius over the section's perimeter times a whole turn,
 * about the border's own phase. The right foot's phases are reversed.
 */
export namespace AutoMovieHumanFootMalleolusWindow {
  /** The place of a malleolus's window. */
  export function of(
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
    const perMm: number = 1 / Math.max(1e-3, Math.hypot(...AutoMovieHumanFootGeometry.sub(near, at)));

    // The reach round the section, in phase, from the section's perimeter.
    const section: IAutoMovieHumanFootBody.ISection = body.section(station);
    const ring: Vec3[] = section.ring;
    let perimeter: number = 0;
    ring.forEach((p: Vec3, i: number): void => {
      perimeter += Math.hypot(...AutoMovieHumanFootGeometry.sub(ring[(i + 1) % ring.length]!, p));
    });
    const reach: number = AutoMovieHumanFootMalleolusBump.WINDOW * input.radius;
    const centre: number =
      input.which === "lateral" ? section.lateral : section.medial;
    const half: number = (reach / perimeter) * AutoMovieHumanFootGeometry.TWO_PI;
    const left: [number, number] = [
      AutoMovieHumanFootGeometry.wrap(centre - half),
      AutoMovieHumanFootGeometry.wrap(centre + half),
    ];

    return {
      stations: [station - reach * perMm, station + reach * perMm],
      phases:
        input.sign === 1
          ? left
          : [AutoMovieHumanFootGeometry.wrap(AutoMovieHumanFootGeometry.TWO_PI - left[1]), AutoMovieHumanFootGeometry.wrap(AutoMovieHumanFootGeometry.TWO_PI - left[0])],
    };
  }
}

type Vec3 = AutoMovieVector3Tuple;

/*
 * Bisections that close the station where a border reaches a height.
 */
const BISECTIONS: number = 48;
