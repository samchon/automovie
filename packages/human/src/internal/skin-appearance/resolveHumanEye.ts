import type {
  IAutoMovieHumanEyeAppearance,
  IAutoMovieHumanPigmentation,
} from "@automovie/interface";

import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import { decodeHumanSrgb } from "./decodeHumanSrgb";
import { deriveHumanSeed } from "./deriveHumanSeed";

interface IEyeLook {
  readonly palette: {
    readonly stroma: readonly [number, number, number];
    readonly collarette: readonly [number, number, number];
  };
  readonly pattern: {
    readonly fibers: number;
    readonly contrast: number;
    readonly ring: number;
    readonly limbalWidth: number;
    readonly limbalDarkness: number;
    readonly vessels: number;
    readonly redness: number;
  };
  readonly seed: number;
}

const DEFAULT_PATTERN: IEyeLook["pattern"] = {
  fibers: 180,
  contrast: 0.58,
  ring: 0.38,
  limbalWidth: 0.12,
  limbalDarkness: 0.78,
  vessels: 52,
  redness: 1,
};

/**
 * Resolve one eye's linear iris palette, radial pattern parameters and seed.
 *
 * Per-side overrides (`pigmentation.eyes.left` / `right`) support heterochromia
 * and independent eye seeds.
 *
 * @param pigmentation Authored iris colour and per-eye overrides.
 * @param side Eye side (`"left"` or `"right"`).
 * @param seed Person-level seed used when the eye specifies none of its own.
 */
export function resolveHumanEye(
  { iris, eyes }: Pick<IAutoMovieHumanPigmentation, "eyes" | "iris">,
  side: "left" | "right",
  seed: number,
): IEyeLook {
  const { iris: own, seed: drawn, ...pattern }: IAutoMovieHumanEyeAppearance =
    eyes?.[side] ?? {};
  return {
    palette: resolvePalette(own ?? iris),
    pattern: { ...DEFAULT_PATTERN, ...pattern },
    seed: drawn ?? deriveHumanSeed(String(seed), side),
  };
}

function resolvePalette(
  iris: IAutoMovieHumanPigmentation["iris"],
): IEyeLook["palette"] {
  if (typeof iris === "string") return HUMAN_IRIS_PALETTE[iris];
  return {
    stroma: decodeHex(iris.outer),
    collarette: decodeHex(iris.inner),
  };
}

function decodeHex(hex: string): readonly [number, number, number] {
  const r: number = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g: number = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b: number = Number.parseInt(hex.slice(5, 7), 16) / 255;
  return [decodeHumanSrgb(r), decodeHumanSrgb(g), decodeHumanSrgb(b)];
}
