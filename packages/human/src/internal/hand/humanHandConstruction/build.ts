import type { AutoMovieVector3Tuple, IAutoMovieHumanArmPrior, IAutoMovieHumanDigitCentreLine, IAutoMovieHumanHandConstruction, IAutoMovieHumanHandDigit, IAutoMovieHumanHandFinger, IAutoMovieHumanHandForm, IAutoMovieHumanHandWrist, IAutoMovieHumanNailWindow, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanHandDigitChain } from "../../../generation/AutoMovieHumanHandDigitChain";
import { AutoMovieHumanHandFingers } from "../../../generation/AutoMovieHumanHandFingers";
import { AutoMovieHumanHandForm } from "../../../generation/AutoMovieHumanHandForm";
import { AutoMovieHumanHandMap } from "../../../generation/AutoMovieHumanHandMap";
import { AutoMovieHumanHandPalm } from "../../../generation/AutoMovieHumanHandPalm";
import { AutoMovieHumanHandSide } from "../../../generation/AutoMovieHumanHandSide";
import { AutoMovieHumanHandSkinTargets } from "../../../generation/AutoMovieHumanHandSkinTargets";
import { AutoMovieHumanHandSolve } from "../../../generation/AutoMovieHumanHandSolve";

export function build<A extends IAutoMovieHumanHandWrist>(
  input: Omit<IAutoMovieHumanHandConstruction.IInput<A>, "key">,
  hand: IAutoMovieHumanHandForm = AutoMovieHumanHandForm.form(),
): IAutoMovieHumanHandConstruction.IBuilt<A> {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    AutoMovieHumanArmPrior.PRIOR.hand;
  const sign: 1 | -1 = input.side === "left" ? 1 : -1;

  // The knuckle section the solve meets is read on the meshed skin, not on
  // the chains, because the webs' columns carry the hand's border out to the
  // index and little fingers' roots (see the skin targets).
  const targets: IBuildTargets = AutoMovieHumanHandSkinTargets.skinTargets(
    input.calibration,
    hand,
    input.given,
    input.circumference,
    input.wristTape,
    input.makeArm,
  );
  const { measures, law, joints } = AutoMovieHumanHandSolve.solve(
    hand,
    input.given,
    input.circumference,
    input.wristTape,
    input.makeArm,
    targets,
    input.calibration.diagnostics,
  );

  // Every digit stands on its bones: the thumb from its root through its MCP,
  // each finger from its knuckle, the middle one reaching the hand length.
  const fingers: IAutoMovieHumanHandFinger[] =
    AutoMovieHumanHandFingers.digitsOf(hand, measures, law, joints);
  const lines: IAutoMovieHumanDigitCentreLine[] = hand.digits.map(
    (
      _: IAutoMovieHumanHandDigit,
      i: number,
    ): IAutoMovieHumanDigitCentreLine => {
      const own: IAutoMovieHumanHandFinger = fingers[i]!;
      return {
        name: prior.digits[i]!.name.replace("{side}", input.side),
        line: own.points
          .filter(
            (_p: AutoMovieVector3Tuple, k: number): boolean =>
              k % LINE_EVERY === 0,
          )
          .map(
            (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
              AutoMovieHumanHandSide.sided(p, sign),
          ),
        tip: AutoMovieHumanHandSide.sided(own.pole, sign),
        joint: AutoMovieHumanHandSide.sided(joints.mcps[i]!, sign),
        joints: [...own.joints, own.pole].map(
          (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
            AutoMovieHumanHandSide.sided(p, sign),
        ),
      };
    },
  );
  const thumb: IBuildThumb = {
    cmc: AutoMovieHumanHandSide.sided(joints.cmc, sign),
    mcp: AutoMovieHumanHandSide.sided(joints.mcps[0]!, sign),
  };
  if (!input.lofted)
    return {
      measures,
      law,
      joints,
      lines,
      thumb,
      palm: null,
      digits: [],
      poles: [],
      nails: [],
    };

  // The chains, from the same bones, in the left frame reflected to the side.
  function map(q: readonly [number, number, number]): AutoMovieVector3Tuple {
    return AutoMovieHumanHandMap.handPoint(q, measures, law.wrist);
  }
  return {
    measures,
    law,
    joints,
    lines,
    thumb,
    palm: AutoMovieHumanHandPalm.palmOf(hand, map, input.side, sign),
    digits: hand.digits.map(
      (d: IAutoMovieHumanHandDigit, i: number): IAutoMovieLoftChain =>
        AutoMovieHumanHandDigitChain.fingerOf(
          d,
          i,
          fingers[i]!,
          input.side,
          sign,
        ),
    ),
    poles: hand.digits.map(
      (
        _: IAutoMovieHumanHandDigit,
        i: number,
      ): IAutoMovieHumanSurfacePole => ({
        chain: prior.digits[i]!.name.replace("{side}", input.side),
        end: "bottom",
        critical: true,
        point: AutoMovieHumanHandSide.sided(fingers[i]!.pole, sign),
      }),
    ),
    // A digit chain's station is the length back from its cap
    // (`AutoMovieHumanHandDigitChain`), along the straight distal line.
    nails: hand.digits.map(
      (_: IAutoMovieHumanHandDigit, i: number): IAutoMovieHumanNailWindow => {
        const own: IAutoMovieHumanHandFinger = fingers[i]!;
        return {
          chain: prior.digits[i]!.name.replace("{side}", input.side),
          root: own.cap - own.nail.root,
          edge: Math.max(0, own.cap - own.nail.edge),
          width: own.nail.width,
          dorsal: AutoMovieHumanHandSide.sided(own.nail.dorsal, sign),
        };
      },
    ),
  };
}

/*
 * Points of a digit's centre line per point handed to the skeleton.
 */
const LINE_EVERY: number = 8;

interface IBuildTargets {
  breadth: number;
  girth: number;
}

interface IBuildThumb {
  cmc: AutoMovieVector3Tuple;
  mcp: AutoMovieVector3Tuple;
}
