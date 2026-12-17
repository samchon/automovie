import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeBreadth,
  IAutoMovieHumanFootToeLines,
} from "@automovie/interface";

import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";
import { humanFootToePulpPrepareFactor } from "../foot-toe-pulp/humanFootToePulpPrepareFactor";
import { humanFootToeRootFlarePrepareFactor } from "../foot-toe-root-flare/humanFootToeRootFlarePrepareFactor";
import { humanFootToeShaftHalf } from "../foot-toe-shaft/humanFootToeShaftHalf";
import { humanFootToeSpacingLimit } from "../foot-toe-spacing/humanFootToeSpacingLimit";
import { humanFootToeTaperPrepareTaper } from "../foot-toe-taper/humanFootToeTaperPrepareTaper";

/** A toe's breadth. */
export function humanFootToeBreadthOf(
  input: IAutoMovieHumanFootToeBreadth.IInput,
): IAutoMovieHumanFootToeBreadth.IBreadth {
  const head: AutoMovieVector3Tuple = input.lines[input.index]!.head;
  const tip: AutoMovieVector3Tuple = input.lines[input.index]!.tip;
  const length: number = Math.hypot(...AutoMovieCoreSolidVector.sub(tip, head));
  const tangent: AutoMovieVector3Tuple = humanLimbFrameUnit(
    AutoMovieCoreSolidVector.sub(tip, head),
  );
  function pointAt(s: number): AutoMovieVector3Tuple {
    return AutoMovieCoreSolidVector.add(
      head,
      AutoMovieCoreSolidVector.scale(tangent, s),
    );
  }
  const neighbours: IAutoMovieHumanFootToeLines.ILine[] = [
    input.index - 1,
    input.index + 1,
  ]
    .filter((i: number): boolean => i >= 0 && i < input.lines.length)
    .map((i: number): IAutoMovieHumanFootToeLines.ILine => input.lines[i]!);
  const shaft: number = humanFootToeShaftHalf(input.frame, input.index);

  // The toe's own half breadth: the shaft tapered by the span law, widened
  // by the root's flare and the pulp.
  const flare: (s: number) => number =
    humanFootToeRootFlarePrepareFactor(length);
  const taper: ReturnType<typeof humanFootToeTaperPrepareTaper> =
    humanFootToeTaperPrepareTaper(
      input.index,
      length,
      shaft,
      input.frame.toeProfiles?.[input.index]?.knots,
    );
  const pulp: (ratio: number) => number =
    humanFootToePulpPrepareFactor(input.index);
  function shape(s: number): number {
    return shaft *
    taper(s)[0] *
    flare(s) *
    pulp(s / length);
  }

  return {
    head,
    tip,
    length,
    tangent,
    pointAt,
    taper,
    shape,
    half: (s: number): number =>
      humanFootToeSpacingLimit(shape(s), pointAt(s), neighbours),
  };
}
