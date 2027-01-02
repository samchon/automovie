import { FEEDING_BOTTLE_REFERENCE } from "./FEEDING_BOTTLE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeFeedingBottle } from "../../../../templates/props/AutoMovieArchetypeFeedingBottle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { FEEDING_BOTTLE_BUILD } from "../container-geometry/FEEDING_BOTTLE_BUILD";
import { FEEDING_BOTTLE_COLORS } from "../container-geometry/FEEDING_BOTTLE_COLORS";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";
import { turnedPiece } from "../object-parts/turnedPiece";
import { forwarded } from "../part-templates/mechanism/forwarded";

type Measure = IObjectPart.Measure;

/** An infant's bottle, its barrel drawn in to a hollow teat. */
export function declareFeedingBottlePart(
  params: AutoMovieArchetypeFeedingBottle.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFeedingBottle.REFERENCE = FEEDING_BOTTLE_REFERENCE;
  const build: AutoMovieArchetypeFeedingBottle.IBuild = {
    ...FEEDING_BOTTLE_BUILD,
    ...params.build,
    teat: { ...FEEDING_BOTTLE_BUILD.teat, ...params.build?.teat },
  };
  const colors = { ...FEEDING_BOTTLE_COLORS, ...params.colors };
  const { wall, neck, teat, barrelOpacity } = build;
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const { size, kg } = ownSizes(reference, params, [params.matter, params.build, params.milk]);
  const milk = params.milk;
  const totalKg: Measure | undefined =
    kg !== undefined && milk !== undefined
      ? difference<string>(kg, milk.mass)
      : kg;
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const barrel: Measure = difference<string>(size.height, size.teatLength);
  const foot: Measure = scaled<string>(0.5, size.teatDiameter);
  const neckRadius: Measure = scaled<string>(neck, foot);
  const tip: Measure = scaled<string>(teat.tip, foot);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius },
      { y: difference<string>(barrel, scaled<string>(SHOULDER, radius)), radius },
      { y: barrel, radius: neckRadius },
    ],
    wall,
    floor: wall,
    matter,
  });
  const { rest, inside } = vessel.sites;
  const bodyPiece: IObjectPart.IPiece = {
    ...vessel.pieces.body,
    color: colors.barrel,
    opacity: barrelOpacity,
    drawing: turnedForm([
      [0.9, 0],
      [0.98, 0.02],
      [1, 0.06],
      [1, 0.8],
      [0.95, 0.87],
      [0.84, 0.94],
      [0.72, 0.98],
      [0.7, 1],
    ]),
  };
  const nipplePiece: IObjectPart.IPiece = turnedPiece(
    [
      { y: 0, radius: foot, bore: scaled<string>(teat.bore, foot) },
      {
        y: scaled<string>(teat.flange, size.teatLength),
        radius: foot,
        bore: scaled<string>(teat.bore, foot),
      },
      {
        y: size.teatLength,
        radius: tip,
        bore: scaled<string>(teat.hole, foot),
      },
    ],
    {
      matter: "rubber",
      color: colors.teat,
      kg: size.teatMass,
      at: [0, barrel, 0],
      drawing: ROUND_DRESSES.easedRing,
    },
  );
  const bottle = declareObjectPart({
    kg: totalKg,
    pieces: milk === undefined
      ? { body: bodyPiece, nipple: nipplePiece }
      : { barrel: bodyPiece, teat: nipplePiece },
    sites: {
      rest,
      inside,
      grip: bodyGrip(
        [0, scaled<string>(0.5, barrel), 0],
        "y-z",
        scaled<string>(0.6, barrel),
        radius,
        { matter },
      ),
      teat: {
        at: [0, size.height, 0],
        surface: { type: "round", radius: tip },
        matter: "rubber",
      },
    },
  });
  if (milk === undefined) return bottle;
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(bottle, {
        draw: {
          family: "feedingBottle",
          units: { mass: "kg", teatMass: "kg", milkMass: "kg", milkLevel: "" },
          limits: {
            milkLevel: AutoMovieArchetypeDraw.limitRange(
              "",
              0,
              1,
              "The milk level lies between empty and full.",
            ),
          },
          constraints: [
            {
              terms: { mass: 1, teatMass: -1, milkMass: -1 },
              minimum: 0,
              open: "minimum",
              reason: "The milk leaves positive barrel mass.",
            },
          ],
          unseeded: "midpoint",
        },
        bindings: {
          mass: kg ?? reference.mass,
          teatMass: size.teatMass,
          milkMass: milk.mass,
          milkLevel: milk.level,
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", bottle),
  });
}

/** Height of the sloping shoulder as a share of the barrel's radius, an estimate. */
const SHOULDER = 0.4;
