import type { AutoMovieVector3Tuple, IAutoMovieHumanHandDigit, IAutoMovieHumanHandWindow, IAutoMovieHumanInterosseousValley } from "@automovie/interface";
import { HUMAN_HAND_WINDOW_HYPOTHENAR } from "../hand-window/HUMAN_HAND_WINDOW_HYPOTHENAR";
import { HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE } from "../palm-palmar-sector/HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE";
import { humanHandWindowMass } from "../hand-window/humanHandWindowMass";
import { humanInterosseousValleyDepth } from "../../digit/interosseous-valley/humanInterosseousValleyDepth";
import { humanMetacarpalArchRadius } from "../metacarpal-arch/humanMetacarpalArchRadius";
import { humanPalmPalmarSectorArc } from "../palm-palmar-sector/humanPalmPalmarSectorArc";
import { humanSeamCarveDent } from "../../seam/seam-carve/humanSeamCarveDent";
import { humanSeamUnionBody } from "../../seam/seam-union/humanSeamUnionBody";
import { humanSeamUnionBump } from "../../seam/seam-union/humanSeamUnionBump";
import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";

/**
 * A palm section with its reliefs.
 *
 * @param digits The hand form's digits, thumb first.
 * @param ring The section's points, form axes, mm of the form.
 * @param start The palm's first section's place along the hand, `a`.
 */
export function humanPalmReliefRing(
  digits: readonly IAutoMovieHumanHandDigit[],
  ring: readonly AutoMovieVector3Tuple[],
  start: number,
): AutoMovieVector3Tuple[] {
  const fingers: readonly IAutoMovieHumanHandDigit[] = digits.slice(1);
  const cs: number[] = ring.map((q: AutoMovieVector3Tuple): number => q[2]);
  const bs: number[] = ring.map((q: AutoMovieVector3Tuple): number => q[1]);
  const middle: number = (Math.max(...cs) + Math.min(...cs)) / 2;
  const half: number = Math.max(
    1e-6,
    (Math.max(...cs) - Math.min(...cs)) / 2,
  );
  const palm: number = (Math.max(...bs) - Math.min(...bs)) / 2;

  // The valleys between neighbouring metacarpals, thumb side first.
  const valleys: IRingValley[] = fingers
    .slice(0, -1)
    .map(
      (
        d: IAutoMovieHumanHandDigit,
        i: number,
      ): {
        input: IAutoMovieHumanInterosseousValley.IInput;
        head: number;
      } => {
        const e: IAutoMovieHumanHandDigit = fingers[i + 1]!;
        const radius: number =
          (humanMetacarpalArchRadius({
            centre: [d.centre[1], d.centre[2]],
            root: d.width[0]!.halfWidth,
          }) +
            humanMetacarpalArchRadius({
              centre: [e.centre[1], e.centre[2]],
              root: e.width[0]!.halfWidth,
            })) /
          2;

        return {
          input: {
            towardThumb: d.centre[1],
            towardLittleFinger: e.centre[1],
            radius,
          },
          head: (d.centre[0] + e.centre[0]) / 2,
        };
      },
    );

  // The hypothenar's share of the palm along the fifth metacarpal: its
  // window spans the palm from its first section, the seam with the heel,
  // where it vanishes, to the fifth finger's root, so its half length
  // (LENGTH_SHARE of the metacarpal) is half that run.
  const little: IAutoMovieHumanHandDigit = fingers[fingers.length - 1]!;
  const run: number = Math.max(1, little.centre[0] - start);
  const hypothenar: IAutoMovieHumanHandWindow.IMassSize = {
    length: run / (2 * HUMAN_HAND_WINDOW_HYPOTHENAR.length),
    width: palm,
    depth: palm,
  };
  const belly: number = start + run / 2;

  // The palmar sector's pad: the half ellipse between the section's radial
  // and ulnar side points (its extremes across the hand), sampled and read
  // at each point's place across; it joins the palmar face by the smooth
  // union, its blend width from its own depth and half width.
  const radial: AutoMovieVector3Tuple = ring.reduce(
    (
      m: AutoMovieVector3Tuple,
      q: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => (q[1] > m[1] ? q : m),
    ring[0]!,
  );
  const ulnar: AutoMovieVector3Tuple = ring.reduce(
    (
      m: AutoMovieVector3Tuple,
      q: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => (q[1] < m[1] ? q : m),
    ring[0]!,
  );
  const pad: [number, number][] = humanPalmPalmarSectorArc(
    {
      sides: [
        [radial[1], radial[2]],
        [ulnar[1], ulnar[2]],
      ],
      bone: middle,
    },
    PAD_SAMPLES,
  ).sort((x: [number, number], y: [number, number]): number => x[0] - y[0]);
  const padHalf: number =
    Math.hypot(radial[1] - ulnar[1], radial[2] - ulnar[2]) / 2;
  const padWidth: number = humanSeamUnionWidth(
    HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE * padHalf,
    padHalf,
  );

  // The pad grows from its chord at the palm's first section (the seam with
  // the heel) to its full depth at the knuckles, by the smooth step of the
  // way along, as the valleys do.
  const head: number =
    fingers.reduce(
      (s: number, d: IAutoMovieHumanHandDigit): number => s + d.centre[0],
      0,
    ) / fingers.length;
  const along: number = Math.min(
    1,
    Math.max(
      0,
      (ring.reduce(
        (s: number, q: AutoMovieVector3Tuple): number => s + q[0],
        0,
      ) /
        ring.length -
        start) /
        Math.max(1e-6, head - start),
    ),
  );
  const grow: number = along * along * (3 - 2 * along);
  function chord(b: number): number {
    return radial[2] +
    ((b - radial[1]) * (ulnar[2] - radial[2])) / (ulnar[1] - radial[1] || 1);
  }
  function padAt(b: number): number {
    if (b <= pad[0]![0] || b >= pad[pad.length - 1]![0]) return -Infinity;
    const j: number = pad.findIndex(
      (p: [number, number]): boolean => p[0] >= b,
    );
    const lo: [number, number] = pad[j - 1]!;
    const hi: [number, number] = pad[j]!;
    const c: number =
      lo[1] + ((b - lo[0]) / (hi[0] - lo[0] || 1)) * (hi[1] - lo[1]);

    // One blend width inside its arc, so the pad's border, where the arc
    // meets the side points, lies buried in the face by that width and the
    // union leaves the face there untouched.
    return chord(b) - padWidth + grow * (c - chord(b));
  }

  return ring.map((q: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const dorsal: number = Math.min(1, Math.max(0, (middle - q[2]) / half));
    const palmar: number = Math.min(1, Math.max(0, (q[2] - middle) / half));
    const sink: number = valleys.reduce(
      (
        sum: number,
        v: { input: IAutoMovieHumanInterosseousValley.IInput; head: number },
      ): number =>
        sum +
        humanInterosseousValleyDepth(
          v.input,
          q[1],
          (q[0] - start) / Math.max(1e-6, v.head - start),
        ),
      0,
    );
    const rise: number = humanHandWindowMass(
      HUMAN_HAND_WINDOW_HYPOTHENAR,
      hypothenar,
      q[0] - belly,
      q[1] - little.centre[1],
    );

    // A dorsal point's distance from the section's middle only shrinks by
    // the declared recess, a palmar point's only grows by the eminence.
    if (dorsal > 0)
      return [
        q[0],
        q[1],
        middle - humanSeamCarveDent(middle - q[2], -dorsal * sink),
      ];

    const face: number = humanSeamUnionBody(
      q[2] - middle,
      padAt(q[1]) - middle,
      padWidth,
    );

    return [
      q[0],
      q[1],
      middle + humanSeamUnionBump(face, palmar * rise),
    ];
  });
}

interface IRingValley {
  input: IAutoMovieHumanInterosseousValley.IInput;
  head: number;
}

/**
 * Points of the palmar pad's arc read across the hand.
 */
const PAD_SAMPLES: number = 65;
