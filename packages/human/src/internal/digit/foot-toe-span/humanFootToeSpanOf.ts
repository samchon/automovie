import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootPrior,
  IAutoMovieHumanFootToeBreadth,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { HUMAN_HAND_WINDOW_PULP } from "../../hand/hand-window/HUMAN_HAND_WINDOW_PULP";
import { humanHandWindowMass } from "../../hand/hand-window/humanHandWindowMass";
import { humanSeamUnionBump } from "../../seam/seam-union/humanSeamUnionBump";
import { humanFootToeBreadthOf } from "../foot-toe-breadth/humanFootToeBreadthOf";
import { humanFootToeCapOf } from "../foot-toe-cap/humanFootToeCapOf";
import { humanFootToeRootOf } from "../foot-toe-root/humanFootToeRootOf";
import { HUMAN_NAIL_PLATE_LENGTH_SHARE } from "../nail-plate/HUMAN_NAIL_PLATE_LENGTH_SHARE";
import { humanNailPlateSize } from "../nail-plate/humanNailPlateSize";

/** A toe's span. */
export function humanFootToeSpanOf(
  input: IAutoMovieHumanFootToeSpan.IInput,
): IAutoMovieHumanFootToeSpan.IToe {
  const t: IAutoMovieHumanFootPrior.IToe =
    HUMAN_FOOT_PRIOR_PRIOR.toes[input.index]!;
  const breadth: IAutoMovieHumanFootToeBreadth.IBreadth =
    humanFootToeBreadthOf(input);
  const cap: number = humanFootToeCapOf(breadth, input.index);

  // The toe's depths follow its own half breadth before its taper, each
  // half tapered by its own share; the distal pad adds the fingertip
  // pulp's fullness on the plantar side, its middle halfway from the last
  // joint to the apex. Past the cap the section stays the cap's: the dome
  // closes on it.
  const joint: number = t.joints[t.joints.length - 1]! * breadth.length;
  const middle: number = (joint + breadth.length) / 2;
  function size(s: number): [number, number, number] {
    const at: number = Math.min(s, cap);
    const taper: [number, number, number] = breadth.taper(at);
    const depth: number = (2 * breadth.shape(at) * t.depth) / taper[0];
    const plantar: number =
      depth * (1 - HUMAN_FOOT_PRIOR_PRIOR.toeDorsal) * taper[1];
    const pad: number = humanHandWindowMass(
      input.frame.toeProfiles?.[input.index]?.pulp ?? HUMAN_HAND_WINDOW_PULP,
      {
        length: breadth.length - joint,
        width: breadth.half(middle),
        depth: plantar,
      },
      at - middle,
      0,
    );

    return [
      breadth.half(at),
      depth * HUMAN_FOOT_PRIOR_PRIOR.toeDorsal * taper[2],
      humanSeamUnionBump(plantar, pad),
    ];
  }

  // The first own section from the toe's own clefts (the neighbours' gaps
  // on either side of it) and its own size, read at the toe's head height.
  const clefts: AutoMovieVector3Tuple[] = [input.index - 1, input.index]
    .filter(
      (c: number): boolean =>
        c >= 0 && c < HUMAN_FOOT_PRIOR_PRIOR.clefts.length,
    )
    .map(
      (c: number): AutoMovieVector3Tuple =>
        input.frame.at(
          HUMAN_FOOT_PRIOR_PRIOR.clefts[c]![0],
          HUMAN_FOOT_PRIOR_PRIOR.clefts[c]![1],
          breadth.head[1],
        ),
    );
  const first: number = humanFootToeRootOf(
    breadth,
    clefts,
    (s: number): number => {
      const q: [number, number, number] = size(s);

      return (q[1] + q[2]) / 2;
    },
    cap,
  );

  // The nail plate on the distal phalanx, from the joint to the apex: the
  // fingers' plate law (`AutoMovieHumanNailPlate`), its free edge at the cap.
  const plate: IAutoMovieHumanNailPlate.ISize = humanNailPlateSize({
    origin: [0, 0, 0],
    along: [1, 0, 0],
    normal: [0, 0, 1],
    phalanx: breadth.length - joint,
    width:
      2 *
      size(
        cap - HUMAN_NAIL_PLATE_LENGTH_SHARE * (breadth.length - joint),
      )[0],
  });

  return {
    name: t.name,
    order: t.order,
    sections: t.sections,
    head: breadth.head,
    tangent: breadth.tangent,
    size,
    first,
    cap,
    pole: breadth.tip,
    lateral: input.frame.lateral,
    nail: { root: cap - plate.length, edge: cap, width: plate.width },
  };
}
