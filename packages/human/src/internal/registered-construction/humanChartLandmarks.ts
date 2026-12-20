import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadLane,
  IAutoMovieHumanLimbRest,
} from "@automovie/interface";

// Only compare centres actually used to place the source curves. The
// intervening spinal, atlas, jaw and midfoot pivots belong to the survey.
export function humanChartLandmarks(
  head: IAutoMovieHumanHeadLane.IPrepared,
  arms: Record<"left" | "right", IAutoMovieHumanLimbRest.IArm>,
  rest: IAutoMovieHumanLimbRest.IOutput,
): Map<AutoMovieHumanJointName, AutoMovieVector3Tuple> {
  const marks: Map<AutoMovieHumanJointName, AutoMovieVector3Tuple> = new Map();
  marks.set("neck", head.skeleton.neckBase);
  marks.set("head", head.skeleton.occiput);
  for (const eye of head.eyes) marks.set(`${eye.side}Eye`, eye.centre);
  for (const side of ["left", "right"] as const) {
    const { bones, hand }: IAutoMovieHumanLimbRest.IArm = arms[side];
    marks.set(`${side}UpperArm`, bones.shoulder);
    marks.set(`${side}LowerArm`, bones.elbow);
    marks.set(`${side}Hand`, bones.wrist);
    marks.set(`${side}ThumbMetacarpal`, hand.thumb.centres[0]!);
    marks.set(`${side}ThumbProximal`, hand.thumb.centres[1]!);
    marks.set(`${side}ThumbDistal`, hand.thumb.centres[2]!);
    for (const finger of ["Index", "Middle", "Ring", "Little"] as const) {
      const centres: AutoMovieVector3Tuple[] = hand.fingers[finger].centres;
      marks.set(`${side}${finger}Proximal`, centres[0]!);
      marks.set(`${side}${finger}Intermediate`, centres[1]!);
      marks.set(`${side}${finger}Distal`, centres[2]!);
    }
    const leg: IAutoMovieHumanLimbRest.ILeg = rest.leg(side);
    marks.set(`${side}UpperLeg`, leg.hip);
    marks.set(`${side}LowerLeg`, leg.knee);
    marks.set(`${side}Foot`, leg.ankle);
    // Local toe centres use the ankle's XZ origin before stance placement.
    function placed(toe: number, joint: number): AutoMovieVector3Tuple {
      const [x, y, z]: AutoMovieVector3Tuple = leg.foot.toes[toe]![joint]!;
      return [x + leg.shift[0], y, z + leg.shift[1]];
    }
    marks.set(`${side}HalluxProximal`, placed(0, 0));
    marks.set(`${side}HalluxDistal`, placed(0, 1));
    for (const toe of [2, 3, 4, 5] as const) {
      marks.set(`${side}Toe${toe}Proximal`, placed(toe - 1, 0));
      marks.set(`${side}Toe${toe}Intermediate`, placed(toe - 1, 1));
      marks.set(`${side}Toe${toe}Distal`, placed(toe - 1, 2));
    }
  }
  return marks;
}
