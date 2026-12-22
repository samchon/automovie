import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanProfile } from "./IHumanProfile";
import type { IHumanRigFrame } from "./IHumanRigFrame";
import type { IHumanRigLine } from "./IHumanRigLine";

// Bisect the bend at each rig point and turn between the bisectors, so
// successive planes fan about a joint instead of crossing each other.
// Double reflection (Wang et al. 2008) carries the front axis without twist.
export function frameHumanRigLine(
  line: IHumanRigLine,
): (at: Pick<IHumanProfile, "segment" | "fraction" | "lean">) => IHumanRigFrame {
  const { points } = line;
  const spans: AutoMovieVector3Tuple[] = [];
  for (let i = 1; i < points.length; ++i) spans.push(direct(V.sub(points[i]!, points[i - 1]!)));
  const tangents: AutoMovieVector3Tuple[] = points.map((_, i) =>
    direct(V.add(spans[Math.max(0, i - 1)]!, spans[Math.min(i, spans.length - 1)]!)));
  const fronts: AutoMovieVector3Tuple[] = [square(line.front, tangents[0]!)];
  for (let i = 1; i < points.length; ++i) {
    const chord: AutoMovieVector3Tuple = V.sub(points[i]!, points[i - 1]!);
    const front: AutoMovieVector3Tuple = reflect(fronts[i - 1]!, chord);
    const bend: AutoMovieVector3Tuple = V.sub(tangents[i]!, reflect(tangents[i - 1]!, chord));
    fronts.push(V.dot(bend, bend) > 0 ? reflect(front, bend) : front);
  }
  return ({ segment, fraction, lean }) => {
    const origin: AutoMovieVector3Tuple = blend(points[segment]!, points[segment + 1]!, fraction);
    const t: number = Math.min(1, Math.max(0, fraction));
    let along: AutoMovieVector3Tuple = direct(blend(tangents[segment]!, tangents[segment + 1]!, t));
    let front: AutoMovieVector3Tuple = square(blend(fronts[segment]!, fronts[segment + 1]!, t), along);
    let side: AutoMovieVector3Tuple = V.cross(along, front);
    if (lean) {
      [side, along] = turn(side, along, lean[0]);
      [front, along] = turn(front, along, lean[1]);
    }
    return { origin, side, front, along };
  };
}

function blend(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, t: number): AutoMovieVector3Tuple {
  return V.combine([[1 - t, a], [t, b]]);
}

function direct(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = V.unit(v);
  if (!unit) throw new RangeError("Coincident or reversing rig points");
  return unit;
}

function square(v: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return direct(V.combine([[1, v], [-V.dot(v, axis), axis]]));
}

function reflect(v: AutoMovieVector3Tuple, normal: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return V.combine([[1, v], [-2 * V.dot(v, normal) / V.dot(normal, normal), normal]]);
}

// Lift the first axis towards the second by an angle in degrees.
function turn(
  a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, degrees: number,
): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const c: number = Math.cos(degrees * Math.PI / 180);
  const s: number = Math.sin(degrees * Math.PI / 180);
  return [V.combine([[c, a], [s, b]]), V.combine([[c, b], [-s, a]])];
}
