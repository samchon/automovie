import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanTrunkSolution, IAutoMovieHumanTrunkViewLaws } from "@automovie/interface";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";
import { AutoMovieHumanTrunkViewPart } from "../../../generation/AutoMovieHumanTrunkViewPart";

export function upperSites(
  solution: IAutoMovieHumanTrunkSolution,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  crotch: number,
  stature: number,
  cervicale: number,
): IAutoMovieHumanTrunkViewLaws.ILaws["upper"] {
  const top: number = measures.cervicaleHeight * scale;
  function table(
    site: string,
    y: number,
  ): IAutoMovieHumanTrunkViewLaws.ILaws["upper"][number] {
    const share: number = (y - crotch) / (top - crotch);
    function read(column: string): number {
      return AutoMovieHumanReferenceOutlines.at(
        AutoMovieHumanReferenceOutlines.TRUNK,
        column,
        share,
      );
    }
    return {
      site,
      y,
      half: read("halfBreadth") * stature,
      front: cervicale + read("front") * stature,
      back: cervicale + read("back") * stature,
      shoulder: (read("shoulderFront") + read("shoulderBack")) / 2,
    };
  }
  const seat: IAutoMovieHumanTrunkSolution["seat"] = solution.seat;
  const chest: number = solution.landmarks.bustPoint[1];
  // The old table's upper breadth includes arms in its horizontal
  // envelope. Torso-only source landmarks instead use the shoulder point
  // set at public biacromial/2, and an axilla one upper-arm
  // circle radius medial to it. The latter is an explicit geometric
  // attachment convention, not a newly fitted anatomical ratio.
  const shoulder: [number, number, number] = solution.landmarks.shoulder;
  const radius: number =
    (measures.upperArmCircumference * scale) / (2 * Math.PI);
  const upper: IAutoMovieHumanTrunkViewLaws.ILaws["upper"] = [
    {
      ...table("axilla", measures.axillaHeight * scale),
      half: shoulder[2] - radius,
    },
    { ...table("acromion", shoulder[1]), half: shoulder[2] },
  ].filter(
    (site: IAutoMovieHumanTrunkViewLaws.ILaws["upper"][number]): boolean =>
      site.y > chest + AutoMovieHumanTrunkViewPart.GAP &&
      site.y < seat.y - AutoMovieHumanTrunkViewPart.GAP,
  );
  return [
    ...upper,
    {
      site: "neck",
      y: seat.y,
      half: seat.width,
      front: seat.front[0],
      back: seat.back[0],
      shoulder: table("neck", seat.y).shoulder,
    },
  ];
}
