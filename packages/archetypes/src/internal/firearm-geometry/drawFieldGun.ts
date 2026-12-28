import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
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
  const breech: number = 0.5 * tube.breech;
  const bore: number = 0.5 * sizes.bore;
  const ring: number = tube.baseRing - tube.trunnionToFace;
  const trunnions: number = ring / tube.baseRing;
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
      drawGunTube({
        span: [0, trunnions],
        length: ring,
        breech,
        muzzle: breech,
        bore,
        bottom: tube.baseRing - tube.boreLength,
      }),
    ),
    within(
      "tube",
      "chase",
      drawGunTube({
        span: [trunnions, 1],
        length: tube.trunnionToFace,
        breech,
        muzzle: 0.5 * tube.swell,
        bore,
      }),
    ),
    within("tube", "cascabel", FIELD_GUN_FORMS.cascabel),
    { part: "stock", form: FIELD_GUN_FORMS.stock },
  ];
}
