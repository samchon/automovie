import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { dressModel } from "../detail-forms/dressModel";
import { edgedForm } from "../detail-forms/edgedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IFieldGunSizes } from "./IFieldGunSizes";
import { declareFieldGunWheel } from "./declareFieldGunWheel";
import { drawGunTube } from "./drawGunTube";
import { gunWheelDress } from "./gunWheelDress";

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, AutoMovieArchetypeCannon.Dimension>;

/** The knob behind the breech from its end to the base ring. */
const CASCABEL = turnedForm([
  [0, 0], [0.3, 0.02], [0.62, 0.12], [0.78, 0.28], [0.8, 0.4], [0.64, 0.56], [0.42, 0.64], [0.44, 0.7],
  [0.76, 0.76], [0.94, 0.84], [1, 1], [0, 1],
]);

/** A beam with chamfers that stop short of both of its ends. */
const STOCK = edgedForm("z", "y", 0.02, [[0, 0], [0.06, 0], [0.08, 0.03], [0.92, 0.03], [0.94, 0], [1, 0]]);

/** The tube with its rings and knob, the sloping stock and the spoked wheels of a field gun. */
export function drawFieldGun(
  build: AutoMovieArchetypeCannon.IFieldGunBuild,
  sizes: IFieldGunSizes,
): readonly Drawing[] {
  const { tube, carriage } = build;
  const breech: number = 0.5 * tube.breech;
  const bore: number = 0.5 * sizes.bore;
  const knob: number = 2 * build.cascabel * breech;
  const ring: number = tube.baseRing - tube.trunnionToFace;
  const trunnions: number = ring / tube.baseRing;
  /** From the ground up to the top of the axle, over which the stock leans. */
  const rise: number = 0.5 * (sizes.wheelDiameter + carriage.arm);
  const within = (assembly: string, part: string, form: Drawing["form"]): Drawing =>
    ({ part: { path: [assembly, part] }, form });
  return [
    within("tube", "breech", drawGunTube({
      span: [0, trunnions], length: ring, breech, muzzle: breech, bore, bottom: tube.baseRing - tube.boreLength,
    })),
    within("tube", "chase", drawGunTube({
      span: [trunnions, 1], length: tube.trunnionToFace, breech, muzzle: 0.5 * tube.swell, bore,
    })),
    within("tube", "cascabel", CASCABEL({ size: { x: knob, y: sizes.length - tube.baseRing, z: knob } })),
    {
      part: "stock",
      form: STOCK({
        size: {
          x: carriage.plates,
          y: build.stockDepth * carriage.plates,
          z: Math.sqrt(carriage.trailContact * carriage.trailContact + rise * rise),
        },
      }),
    },
    ...([1, -1] as const).flatMap((side) => {
      const wheel = declareFieldGunWheel(undefined, side, build, sizes, "");
      return dressModel(wheel, "high", gunWheelDress(side, build)).drawings!.map(({ part, form }) =>
        within(wheel.id, part as string, form as Drawing["form"]));
    }),
  ];
}
