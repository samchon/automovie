import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { easedForm } from "../detail-forms/easedForm";
import { plateForm } from "../detail-forms/plateForm";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { drawGunTube } from "./drawGunTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

/** A cheek whose rear goes down in steps on which the handspikes bear. */
const CHEEK = plateForm(
  "x",
  [
    [-1, -1],
    [-0.35, -1],
    [-0.35, -0.82],
    [0.1, -0.82],
    [0.1, -0.64],
    [0.55, -0.64],
    [0.55, -0.46],
    [1, -0.46],
    [1, 0.92],
    [0.9, 1],
    [-1, 1],
  ],
  [],
  { inset: 0.015, run: 0.06 },
);

/** A beam of the carriage. */
const BEAM = easedForm(0.06);

/**
 * The cast tube of a naval gun, a mortar or a swivel gun, and a naval gun's carriage of two
 * stepped cheeks on two axletrees.
 */
export function drawCannonPieces(
  { kind, build: own }: Exclude<AutoMovieArchetypeCannon.IParams, { kind: "fieldGun" }>,
): readonly Drawing[] {
  const { tube, muzzle, bottom } = { ...CANNON_PIECES_SIZES, ...own };
  const bore = quantity<Dimension>("bore");
  const outer = scaled(0.5 * tube, bore);
  const cast: Drawing = {
    part: "tube",
    form: drawGunTube<Dimension>({
      length: quantity("length"),
      breech: outer,
      muzzle: scaled(muzzle, outer),
      bore: scaled(0.5, bore),
      bottom: scaled(bottom, bore),
    }),
  };
  if (kind !== "navalGun") return [cast];
  const carriage = { ...CANNON_PIECES_SIZES.carriage, ...own?.carriage };
  const { floor, trucks } = carriage;
  const cheek: number = 0.5 * carriage.cheek;
  const fore = scaled(0.5, quantity<Dimension>("frontWheelDiameter"));
  const hind = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  /** The carriage's foot over the deck. */
  const foot = { operator: "max", left: fore, right: hind } as const;
  return [cast, {
    part: "carriage",
    // Lengths beside the shares are metres.
    form: {
      type: "finish",
      bodies: [
        ...[1, -1].map((side) => ({
          form: CHEEK, size: { x: [0, cheek] as const }, at: { x: [side, -side * cheek] as const },
        })),
        { form: BEAM, size: { x: [1, -1.6 * cheek], y: [0, 0.5 * floor], z: 0.94 }, at: { y: [-1, 0.5 * floor] } },
        // Each axletree lies on the axis of its two trucks.
        ...([[fore, trucks], [hind, -trucks]] as const).map(([hub, z]) => ({
          form: BEAM,
          size: { y: [0, 0.5 * cheek] as const, z: [0, 0.5 * cheek] as const },
          at: { y: [-1, difference(hub, foot)] as const, z },
        })),
      ],
    },
  }];
}
