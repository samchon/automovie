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
  const [grip, back] = [handle.length / 2, ahead - own.depth / 2];
  const sides = [["left", spread / 2], ["right", -spread / 2]] as const;
  return {
    on: {
      trunk: {
        solids: {
          surcingle: {
            shape: { type: "box", width: own.width, height: own.thickness, depth: own.depth },
            at: placeOnBack(figure, 0, own.thickness / 2, ahead),
            material: "leather",
            ...looks,
          },
          vaultingPad: {
            shape: { type: "box", width: pad.width, height: pad.thick, depth: pad.length },
            at: placeOnBack(figure, 0, pad.thick / 2, back - pad.length / 2),
            material: "foam",
            color: colors.vaultingPad,
            ...looks,
          },
          ...declareBarrelBand(figure, {
            name: "surcingleBand",
            along: M.plus(figure.saddle, ahead),
            from: 0,
            to: 90,
            width: 2 * radius,
            thickness: 2 * radius,
          }),
          ...Object.assign(
            {},
            ...sides.map(([side, x]) => {
              const at = (y: number, z: number): IStandingBodies.Point =>
                placeOnBack(figure, x, own.thickness + y, ahead + z);
              return {
                ...jointedRods(`${side}Handle`, [at(handle.rise, -grip), at(handle.rise, grip)], own.grip, "leather"),
                ...jointedRods(`${side}HandleFore`, [at(0, grip), at(handle.rise, grip)], own.post, "leather"),
                ...jointedRods(`${side}HandleAft`, [at(0, -grip), at(handle.rise, -grip)], own.post, "leather"),
              };
            }),
          ),
        },
        sites: {
          ...Object.fromEntries(
            sides.map(([side, x]): [string, IStandingBodies.ISite] => [
              `${side}Grip`,
              {
                at: placeOnBack(figure, x, own.thickness + handle.rise, ahead),
                turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
                surface: { type: "span", length: handle.length, radius: own.grip },
              },
            ]),
          ),
          pad: {
            at: placeOnBack(figure, 0, pad.thick, back - pad.length / 2),
            surface: { type: "rectangle", width: pad.width, depth: pad.length },
          },
          seat: frontEdgeSeat(
            placeOnBack(figure, 0, pad.thick, back - own.seat),
            pad.width,
            seatSize,
          ),
        },
      },
    },
  };
}
