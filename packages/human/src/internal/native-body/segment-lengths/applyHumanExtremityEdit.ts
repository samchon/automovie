import type {
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanSegmentLengthRatio } from "./humanSegmentLengthRatio";

/**
 * Apply registered anatomical observations as relative edits of a mirrored bind.
 * The reference measurements must describe this same neutral subject. A skin
 * crease or heel is not a joint centre. Only dimensionless changes between
 * matching protocols are transferred, without claiming absolute tape closure.
 *
 * Palm and whole-hand length must specify one common axial dilation. The thumb
 * crease starts at its MCP, so the metacarpal remains independent. No external
 * observation is inferred from a missing side or from the stored bind.
 */
export function applyHumanExtremityEdit(
  bind: IAutoMovieHumanNativeFields.ILengths,
  reference: IAutoMovieHumanExtremityDimensions,
  target: IAutoMovieHumanExtremityDimensions,
): IAutoMovieHumanNativeFields.ILengths {
  if (
    target.footAssembly === "independent" ||
    reference.footAssembly === "independent"
  )
    throw new Error("independent foot assembly is unsupported");

  // Two divisions of rounded measurements can differ at the last bit.
  function agrees(a: number, b: number): boolean {
    return Math.abs(a - b) <= 4 * Number.EPSILON * Math.max(a, b);
  }
  function paired<K extends string>(
    key: K,
    next: IAutoMovieHumanPair<Record<K, number>>,
    base: IAutoMovieHumanPair<Record<K, number>> | undefined,
  ): number {
    if (base === undefined) throw new Error("missing reference for " + key);
    const left: number = humanSegmentLengthRatio(
      next.left[key],
      base.left[key],
      key,
    );
    const right: number = humanSegmentLengthRatio(
      next.right[key],
      base.right[key],
      key,
    );
    if (!agrees(left, right)) throw new Error("asymmetric ratios for " + key);
    return left;
  }
  function scaled(value: number, ratio: number): number {
    const result: number = value * ratio;
    if (!(result > 0 && Number.isFinite(result)))
      throw new Error("unrepresentable native extremity length");
    return result;
  }

  let lengths: IAutoMovieHumanNativeFields.ILengths = bind;
  if (target.hands !== undefined) {
    const axial: number = paired("handLength", target.hands, reference.hands);
    const breadth: number = paired(
      "handBreadth",
      target.hands,
      reference.hands,
    );
    const thumb: number = paired("thumbLength", target.hands, reference.hands);
    if (!agrees(axial, paired("palmLength", target.hands, reference.hands)))
      throw new Error("independent palm and hand length ratios are unsupported");
    if (axial !== 1 || breadth !== 1 || thumb !== 1) {
      let phalanges: typeof bind.phalanges = bind.phalanges;
      if (axial !== 1 || thumb !== 1) {
        if (thumb !== 1 && bind.phalanges.thumb === undefined)
          throw new Error("missing thumb chain");
        if (axial !== 1 && bind.phalanges.middle === undefined)
          throw new Error("missing middle finger chain");
        phalanges = {};
        for (const [name, bones] of Object.entries(bind.phalanges)) {
          const ratio: number = name === "thumb" ? thumb : axial;
          phalanges[name] = [
            name === "thumb" ? bones[0] : scaled(bones[0], axial),
            scaled(bones[1], ratio),
            scaled(bones[2], ratio),
          ];
        }
      }
      lengths = {
        ...bind,
        handLength: scaled(bind.handLength, axial),
        handBreadth: scaled(bind.handBreadth, breadth),
        phalanges,
      };
    }
  }
  if (target.feet !== undefined) {
    const axial: number = paired("footLength", target.feet, reference.feet);
    const breadth: number = paired("footBreadth", target.feet, reference.feet);
    if (paired("ankleHeight", target.feet, reference.feet) !== 1)
      throw new Error("ankle height is fixed by standing support");
    if (axial !== 1 || breadth !== 1)
      lengths = {
        ...lengths,
        footLength: scaled(bind.footLength, axial),
        footBreadth: scaled(bind.footBreadth, breadth),
      };
  }
  return lengths;
}
