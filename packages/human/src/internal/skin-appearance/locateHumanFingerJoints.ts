import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFingerJoint } from "./IHumanFingerJoint";
import { aimHumanPalm } from "./aimHumanPalm";

/**
 * Locate the joints of the fingers of both rest hands with the frame of the skin over each.
 *
 * A finger's back faces away from the palm. The pad of the thumb faces between the palm and
 * the little finger. A finger or a hand that lacks a joint is left out.
 *
 * @param bones Joints of the figure at rest.
 */
export function locateHumanFingerJoints(
  bones: readonly IAutoMovieResolvedBone[],
): readonly IHumanFingerJoint[] {
  const places: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    bones.map(
      (
        { bone, worldPosition }: IAutoMovieResolvedBone,
      ): [string, IAutoMovieVector3] => [
        bone,
        worldPosition,
      ],
    ),
  );
  const out: IHumanFingerJoint[] = [];
  for (const side of ["left", "right"] as const) {
    const palm: IAutoMovieVector3 | null = aimHumanPalm(bones, side);
    if (palm === null) continue;
    FINGERS.forEach((name: string, finger: number): void => {
      const chain: readonly (IAutoMovieVector3 | undefined)[] = (finger === 0 ? THUMB : FINGER)
        .map((piece: string): IAutoMovieVector3 | undefined => places.get(side + name + piece));
      const [first, second, last]: typeof chain = chain;
      if (first === undefined || second === undefined || last === undefined)
        return;
      const pad: IAutoMovieVector3 = finger > 0
        ? palm
        : V.add(palm, V.normalize(V.subtract(places.get(`${side}LittleProximal`)!, second)));
      const [near, far]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
        [V.normalize(V.subtract(second, first)), V.normalize(V.subtract(last, second))];
      const lay = (
        place: IHumanFingerJoint["place"],
        at: IAutoMovieVector3,
        way: IAutoMovieVector3,
      ): void => {
        const along: IAutoMovieVector3 = V.normalize(way);
        const back: IAutoMovieVector3 = V.normalize(V.subtract(V.scale(along, V.dot(pad, along)), pad));
        out.push({ side, place, finger, at, along, back, across: V.cross(along, back) });
      };
      if (finger > 0) {
        lay("knuckle", first, near);
        lay("root", V.add(first, V.scale(V.subtract(second, first), WEB)), near);
        lay("middle", second, V.add(near, far));
      } else lay("root", second, V.add(near, far));
      lay("end", last, far);
    });
  }
  return out;
}

const FINGERS: readonly string[] = [
  "Thumb",
  "Index",
  "Middle",
  "Ring",
  "Little",
];

const THUMB: readonly string[] = ["Metacarpal", "Proximal", "Distal"];

const FINGER: readonly string[] = ["Proximal", "Intermediate", "Distal"];

/** ESTIMATE: share of the first phalanx that the web between the fingers covers on the side of the palm. */
const WEB: number = 0.45;
