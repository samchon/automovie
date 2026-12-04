import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";

type IFrame = AutoMovieHumanSkinDatum.IFrame;

type IWall = AutoMovieHumanSkinDatum.IWall;

export function skin(point: AutoMovieVector3Tuple, wall: IWall): AutoMovieVector3Tuple {
  const station: number = wall.station(point);
  const [a, b]: readonly [number, number] = wall.ratio(station);
  if (a <= 0 || b <= 0) throw new Error("skin datum ratios must be positive");
  if (a === 1 && b === 1) return point;
  const frame: IFrame = wall.at(station);
  const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(point, [
    frame.origin[0]!,
    frame.origin[1]!,
    frame.origin[2]!,
  ]);
  const u: AutoMovieVector3Tuple = [frame.u[0]!, frame.u[1]!, frame.u[2]!];
  const v: AutoMovieVector3Tuple = [frame.v[0]!, frame.v[1]!, frame.v[2]!];
  return AutoMovieHumanSegmentFrame.add(
    point,
    AutoMovieHumanSegmentFrame.add(
      AutoMovieHumanSegmentFrame.scale(
        u,
        (a - 1) * AutoMovieHumanSegmentFrame.dot(q, u),
      ),
      AutoMovieHumanSegmentFrame.scale(
        v,
        (b - 1) * AutoMovieHumanSegmentFrame.dot(q, v),
      ),
    ),
  );
}
