import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { outline } from "../detail-forms/outline";
import { pocket } from "../detail-forms/pocket";
import { roundedBox } from "../detail-forms/roundedBox";
import { slab } from "../detail-forms/slab";

const FULL = [-0.5, 0.5] as const;

/** Fittings of a vehicle's body whose cells are boxes. Design choices. */
export const BODY_DRESS = {
  /** A bumper across X that sweeps back at its ends, with a rub strip and a plate. */
  bumper: bodies(
    slab("x", [
      [-0.5, [0.2, 0.12], 0.25], [-0.25, [0.11, 0.03], 0.25], [0, [0.08, 0], 0.25],
      [0.25, [0.11, 0.03], 0.25], [0.5, [0.2, 0.12], 0.25],
    ]),
    block([[-0.46, 0.46], [[0.2, 0], [0.32, 0]], [[-0.5, 0.02], [0.5, -0.02]]], "x"),
    block([[[0, -0.9], [0, 0.9]], [-0.3, 0.05], FULL], "z"),
  ),

  /** A post that stands on a foot plate and carries a head plate. */
  pedestal: bodies(
    block([FULL, [-0.5, -0.44], FULL], "y", 0.1),
    slab("y", [[-0.46, 0.1, 0.12], [0, 0.2, 0.12], [0.46, 0.1, 0.12]]),
    block([FULL, [0.44, 0.5], FULL], "y", 0.1),
  ),

  /** A closed base that stands back from the floor under a face board. */
  kick: bodies(
    block([[[-0.5, 0.14], [0.5, -0.14]], [-0.5, -0.2], [[-0.5, 0.14], [0.5, -0.14]]], "y"),
    block([FULL, [-0.24, 0.5], FULL], "y", 0.06),
  ),

  /** A tread plate with raised ribs across its length and a rounded edge. */
  treadle: bodies(
    slab("y", [[-0.5, 0.1, 0.3], [0.2, 0, 0.3], [0.36, 0.1, 0.3]]),
    ...[-0.34, -0.17, 0, 0.17, 0.34].map((at) =>
      block([[-0.4, 0.4], [0, 0.5], [difference<never>(at, 0.045), sum<never>(at, 0.045)]], "x")),
  ),

  /** A machine housing whose sides lean in, with two fans under round grilles. */
  cooler: bodies(
    slab("y", [[-0.5, 0, 0.1], [0.05, 0.12, 0.2], [0.4, 0.27, 0.2]]),
    ...[-0.24, 0.24].flatMap((z): ICellDress.IBody[] => [
      { stud: [[0.62, 0], [0.62, 0.45], [0.58, 0.5], [0.5, 0.5], [0.5, 0.3]], toward: "y", at: [0, [0.5, -0.5], z] },
      { stud: [[0.12, 0], [0.12, 0.17], [0.08, 0.2]], toward: "y", at: [0, [0.5, -0.2], z] },
    ]),
  ),

  /** An upright post between two panes with its cover strip on both faces across X. */
  cover: bodies(
    block([[[-0.5, 0.12], [0.5, -0.12]], FULL, FULL], "y"),
    block([FULL, FULL, [-0.3, 0.3]], "y"),
  ),

  /** A corner post with its edges rolled. */
  column: bodies(slab("y", [[-0.5, 0, 0.28], [0.5, 0, 0.28]])),

  /** A closed bench: a base that stands back from the floor, slats across Z and a front board. */
  bench: bodies(
    block([[-0.49, 0.49], [-0.5, -0.36], [-0.4, 0.4]], "x"),
    block([[-0.5, 0.5], [-0.38, 0.4], [-0.44, 0.44]], "x"),
    ...[-0.4, -0.2, 0, 0.2, 0.4].map((z) => block([[-0.495, 0.495], [0.36, 0.5], [difference<never>(z, 0.09), sum<never>(z, 0.09)]], "x", 0.03)),
    block([[-0.485, 0.485], [0.3, 0.42], [-0.5, 0.5]], "x"),
  ),

  /** A small instrument housing with a sunken face on top and a band toward both ends of Z. */
  console: bodies(
    slab("y", [[-0.5, 0.06, 0.12], [0.5, 0, 0.12]], [
      pocket(0.42, 0.5, [-0.34, 0.34], [-0.34, 0.34], 0.08),
    ]),
    block([[-0.32, 0.32], [-0.3, 0.3], FULL], "z", 0.08),
  ),

  /** A floor board with grooves along Z. */
  grooved: bodies(
    block([FULL, [-0.5, 0.4], FULL], "z"),
    ...[-0.45, -0.35, -0.25, -0.15, -0.05, 0.05, 0.15, 0.25, 0.35, 0.45].map((
      at,
    ) =>
      block([[difference<never>(at, 0.042), sum<never>(at, 0.042)], [0, 0.5], FULL], "z")),
  ),

  /** The coping of a platform along Z: a nosing over a set-back face, and grooves behind it. */
  coping: bodies(
    block([[[-0.5, 0.15], [0.5, -0.15]], [-0.5, 0], FULL], "z"),
    { axis: "z", sections: FULL.map((station) => ({ station, outline: outline(FULL, [-0.1, 0.42], 0.1) })) },
    ...[-0.3, -0.15, 0, 0.15, 0.3].map((at) => block([[difference<never>(at, 0.05), sum<never>(at, 0.05)], [0.2, 0.5], FULL], "z")),
  ),

  /** A rounded casting without sharp edges. */
  cast: roundedBox(0.2),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
