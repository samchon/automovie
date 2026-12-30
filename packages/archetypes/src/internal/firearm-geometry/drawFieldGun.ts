import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { FIELD_GUN_FORMS } from "./FIELD_GUN_FORMS";
import type { IFieldGunSizes } from "./IFieldGunSizes";
import { drawGunTube } from "./drawGunTube";

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, AutoMovieArchetypeCannon.Dimension>;

/** The tube with its rings and knob and the sloping stock of a field gun, whose wheels draw themselves. */
export function drawFieldGun(
  build: AutoMovieArchetypeCannon.IFieldGunBuild,
  sizes: IFieldGunSizes,
): readonly Drawing[] {
  const { tube } = build;
  const breech = scaled<never>(0.5, tube.breech);
  const bore = scaled<never>(0.5, sizes.bore);
  const ring = difference<never>(tube.baseRing, tube.trunnionToFace);
  const trunnions = quotient<never>(ring, tube.baseRing);
  const within = (
    assembly: string,
    part: string,
    form: Drawing["form"],
  ): Drawing =>
    ({ part: { path: [assembly, part] }, form });
  return [
    within(
      "tube",
      "breech",
      drawGunTube<AutoMovieArchetypeCannon.Dimension>({
        span: [0, trunnions],
        length: ring,
        breech,
        muzzle: breech,
        bore,
        bottom: difference<never>(tube.baseRing, tube.boreLength),
      }),
    ),
    within(
      "tube",
      "chase",
      drawGunTube<AutoMovieArchetypeCannon.Dimension>({
        span: [trunnions, 1],
        length: tube.trunnionToFace,
        breech,
        muzzle: scaled<never>(0.5, tube.swell),
        bore,
      }),
    ),
    within("tube", "cascabel", FIELD_GUN_FORMS.cascabel),
    { part: "stock", form: FIELD_GUN_FORMS.stock },
  ];
}
