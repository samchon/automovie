import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { NAVAL_GUN_SIZES } from "../stage-mechanisms/NAVAL_GUN_SIZES";
import { NAVAL_CARRIAGE_FORMS } from "./NAVAL_CARRIAGE_FORMS";
import { drawGunTube } from "./drawGunTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

const { cheek: CHEEK, beam: BEAM } = NAVAL_CARRIAGE_FORMS;

/**
 * The cast tube of a naval gun, a mortar or a swivel gun, and a naval gun's carriage of two
 * stepped cheeks on two axletrees.
 */
export function drawCannonPieces(
  params: Exclude<AutoMovieArchetypeCannon.IParams, { kind: "fieldGun" }>,
): readonly Drawing[] {
  const { tube, muzzle, bottom } = {
    ...(params.kind === "navalGun" ? NAVAL_GUN_SIZES : CANNON_PIECES_SIZES),
    ...params.build,
  };
  const bore = quantity<Dimension>("bore");
  const times = scaled<Dimension>;
  const outer = times(times(0.5, tube), bore);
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
  if (params.kind !== "navalGun") return [cast];
  const carriage = { ...NAVAL_GUN_SIZES.carriage, ...params.build?.carriage };
  const { floor, trucks } = carriage;
  const cheek = times(0.5, carriage.cheek);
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
          form: CHEEK, size: { x: [0, cheek] as const }, at: { x: [side, times(-side, cheek)] as const },
        })),
        { form: BEAM, size: { x: [1, times(-1.6, cheek)], y: [0, times(0.5, floor)], z: 0.94 }, at: { y: [-1, times(0.5, floor)] } },
        // Each axletree lies on the axis of its two trucks.
        ...([[fore, trucks], [hind, times(-1, trucks)]] as const).map(([hub, z]) => ({
          form: BEAM,
          size: { y: [0, times(0.5, cheek)] as const, z: [0, times(0.5, cheek)] as const },
          at: { y: [-1, difference(hub, foot)] as const, z },
        })),
      ],
    },
  }];
}
