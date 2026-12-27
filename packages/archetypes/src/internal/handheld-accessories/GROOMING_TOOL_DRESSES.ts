import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { grooves } from "../detail-forms/grooves";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The visible forms of scissors, a razor and a rod with its reel. */
export const GROOMING_TOOL_DRESSES = {
  scissors: [
    // A riveted pivot, hollow in the middle of both of its ends.
    [/^screw$/, turnedForm([
      [0, 0.16], [0.45, 0.16], [0.62, 0], [0.88, 0], [1, 0.1], [1, 0.9], [0.88, 1], [0.62, 1], [0.45, 0.84], [0, 0.84],
    ])],
    // Each half is flat on the side of the other one, and its outer side is ground.
    [/^blade-lower$/, workedEdge("z", [[0, 0], [0.45, 0], [1, 0.6]])],
    [/^blade-upper$/, workedEdge("z", [[0, 0.6], [0.55, 0], [1, 0]])],
  ],
  razor: [
    // A round butt, rubber ribs under the fingers and a neck before the cartridge.
    [/^handle$/, turnedForm([
      [0, 0], [0.5, 0, 0.13], [0.87, 0, 0.5], [0.96, 0, 1], [0.86, 0.24], [0.96, 0.34], ...grooves(0.36, 0.64, 9, 0.92),
      [0.96, 0.68], [0.78, 0.8], [0.62, 0.9], [0.6, 1],
    ])],
    // The bed of the blades, with the fins of a guard before it and a gliding strip behind it.
    [/^head$/, piecedForm(
      { dress: roundedBox(0.12), size: [1, 0.96, 1], at: [0, -0.02, 0] },
      { dress: roundedBox(0.2), size: [0.94, 0.1, 0.62], at: [0, 0.45, 0] },
      ...([[0.41, 0.1], [-0.45, 0.03], [-0.4, 0.03], [-0.35, 0.03]] as const).map((
        [z, wide],
      ): IDetailForm.IPiece => (
        { dress: roundedBox(0.3), size: [0.88, 0.1, wide], at: [0, 0.45, z] }
      )),
    )],
  ],
  spinningRod: [
    // A butt cap, a swelled cork and a winding check before the blank.
    [/^butt-grip$/, turnedForm([
      [0.7, 0], [0.96, 0, 0.2], [1, 0.02], [1, 0.08], [0.9, 0.1], [0.9, 0.12], [0.96, 0.24], [1, 0.42], [1, 0.58],
      [0.94, 0.74], [0.84, 0.9], [0.84, 0.95], [0.74, 0.955], [0.74, 0.99], [0.6, 1],
    ])],
    [/^reel$/, roundedBox(0.34)],
    [/^spool$/, turnedForm([
      [0.9, 0], [1, 0.03], [1, 0.12], [0.78, 0.18], [0.84, 0.5], [0.84, 0.78], [0.96, 0.88], [1, 0.94], [0.96, 1], [0.4, 1], [0.36, 0.94], [0, 0.94],
    ])],
    [/^knob$/, turnedForm([
      [0.4, 0], [0.44, 0.08], [0.8, 0.16], [0.96, 0.32], [1, 0.5], [0.98, 0.72], [0.84, 0.9], [0.5, 0.985], [0, 1],
    ])],
    [/^(stem|axle|arm)$/, ROUND_DRESSES.bar],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
