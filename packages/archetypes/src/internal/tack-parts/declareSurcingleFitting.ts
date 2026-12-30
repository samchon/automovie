import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { jointedRods } from "../part-templates/jointedRods";
import type { ITackBearer } from "./ITackBearer";
import { declareBarrelBand } from "./declareBarrelBand";
import { placeOnBack } from "./placeOnBack";

/**
 * A vaulter's surcingle with two handles on top and a strap down each flank, and the back pad
 * behind it, which a vaulter kneels, stands and sits astride on.
 */
export function declareSurcingleFitting(
  { figure, fit, colors }: ITackBearer,
  { pad, handle, radius, spread, ahead, seatSize }: AutoMovieArchetypeEquid.IVault,
): IQuadrupedFitting {
  const own = fit.surcingle;
  const looks = { weight: { type: "drawing" } } as const;
  const [grip, back] = [M.times(0.5, handle.length), M.less(ahead, M.times(0.5, own.depth))] as const;
  const sides = [["left", M.times(0.5, spread)], ["right", M.times(-0.5, spread)]] as const;
  return {
    on: {
      trunk: {
        solidGroups: [
          ...declareBarrelBand(figure, {
            name: "surcingleBand",
            along: M.plus(figure.saddle, ahead),
            course: "back",
            width: M.times(2, radius),
            thickness: M.times(2, radius),
          }),
        ],
        solids: {
          surcingle: {
            shape: { type: "box", width: own.width, height: own.thickness, depth: own.depth },
            at: placeOnBack(figure, 0, M.times(0.5, own.thickness), ahead),
            material: "leather",
            ...looks,
          },
          vaultingPad: {
            shape: { type: "box", width: pad.width, height: pad.thick, depth: pad.length },
            at: placeOnBack(figure, 0, M.times(0.5, pad.thick), M.less(back, M.times(0.5, pad.length))),
            material: "foam",
            color: colors.vaultingPad,
            ...looks,
          },
          ...Object.assign(
            {},
            ...sides.map(([side, x]) => {
              const at = (y: number, z: IStandingBodies.Measure): IStandingBodies.Point =>
                placeOnBack(figure, x, M.plus(own.thickness, y), M.plus(ahead, z));
              return {
                ...jointedRods(`${side}Handle`, [at(handle.rise, M.times(-1, grip)), at(handle.rise, grip)], own.grip, "leather"),
                ...jointedRods(`${side}HandleFore`, [at(0, grip), at(handle.rise, grip)], own.post, "leather"),
                ...jointedRods(`${side}HandleAft`, [at(0, M.times(-1, grip)), at(handle.rise, M.times(-1, grip))], own.post, "leather"),
              };
            }),
          ),
        },
        sites: {
          ...Object.fromEntries(
            sides.map(([side, x]): [string, IStandingBodies.ISite] => [
              `${side}Grip`,
              {
                at: placeOnBack(figure, x, M.plus(own.thickness, handle.rise), ahead),
                turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
                holds: { turnX: { type: "open" } },
                surface: { type: "span", length: handle.length, radius: own.grip },
              },
            ]),
          ),
          pad: {
            at: placeOnBack(figure, 0, pad.thick, M.less(back, M.times(0.5, pad.length))),
            holds: {},
            surface: { type: "rectangle", width: pad.width, depth: pad.length },
          },
          seat: frontEdgeSeat(
            placeOnBack(figure, 0, pad.thick, M.less(back, own.seat)),
            pad.width,
            seatSize,
          ),
        },
      },
    },
  };
}
